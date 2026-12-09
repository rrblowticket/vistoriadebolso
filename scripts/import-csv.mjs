import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

function findFileRecursive(dir, filename) {
  const entries = readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isFile() && entry.name.toLowerCase() === filename.toLowerCase()) {
      return fullPath;
    }
  }
  for (const entry of entries) {
    if (entry.isDirectory()) {
      const found = findFileRecursive(path.join(dir, entry.name), filename);
      if (found) return found;
    }
  }
  return null;
}

function findImageByName(dir, imageName) {
  return findFileRecursive(dir, path.basename(imageName));
}

function parseDelimitedLine(line, delimiter) {
  if (delimiter === "|" || delimiter === ";") {
    return line.split(delimiter).map((col) => col.trim());
  }
  const cols = [];
  let current = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delimiter && !inQuotes) {
      cols.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  cols.push(current.trim());
  return cols;
}

function parseCsv(csvContent) {
  const lines = csvContent
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) {
    throw new Error("CSV vazio ou sem linhas de dados.");
  }

  const headerLine = lines[0];
  const delimiter = headerLine.includes("|") ? "|" : headerLine.includes(";") ? ";" : ",";
  const headers = parseDelimitedLine(headerLine, delimiter);

  return lines.slice(1).map((line) => {
    const values = parseDelimitedLine(line, delimiter);
    const row = {};
    headers.forEach((header, index) => {
      row[header] = values[index] ?? "";
    });
    return row;
  });
}

function formatModuleTitle(moduleKey, index) {
  const cleaned = moduleKey
    .replace(/^\d+[_-]/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
  const num = String(index + 1).padStart(2, "0");
  return `${num} • ${cleaned}`;
}

function formatThemeTitle(slug) {
  return slug
    .replace(/^\d+[_-]/, "")
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function selectTenCarouselIndices(total) {
  const chosen = new Set();
  if (total <= 10) {
    for (let i = 0; i < total; i++) chosen.add(i);
    return chosen;
  }
  for (let slot = 0; slot < 10; slot++) {
    const idx = Math.min(total - 1, Math.floor((slot * total) / 10));
    chosen.add(idx);
  }
  return chosen;
}

function main() {
  const inputArg = process.argv[2];
  if (!inputArg) {
    console.error("Uso: node scripts/import-csv.mjs <arquivo.zip | pasta>");
    process.exit(1);
  }

  const resolvedInput = path.resolve(inputArg);
  if (!existsSync(resolvedInput)) {
    console.error(`Entrada não encontrada: ${resolvedInput}`);
    process.exit(1);
  }

  let workDir = resolvedInput;
  let tempDir = null;

  if (resolvedInput.toLowerCase().endsWith(".zip")) {
    tempDir = mkdtempSync(path.join(os.tmpdir(), "lowticket-import-"));
    execFileSync("unzip", ["-q", resolvedInput, "-d", tempDir], { stdio: "inherit" });
    workDir = tempDir;
  }

  try {
    const triagePath = findFileRecursive(workDir, "TRIAGEM_TROCA.md");
    if (triagePath) {
      console.log(`\n[import-csv] Nota de triagem encontrada: ${triagePath}`);
      const preview = readFileSync(triagePath, "utf8").split(/\r?\n/).slice(0, 20).join("\n");
      console.log(preview);
    }

    const csvPath = findFileRecursive(workDir, "relatorio_coleta.csv");
    if (!csvPath) {
      throw new Error("Arquivo relatorio_coleta.csv não encontrado na origem.");
    }

    const rows = parseCsv(readFileSync(csvPath, "utf8"));
    console.log(`\n[import-csv] ${rows.length} fichas lidas de ${path.basename(csvPath)}`);

    const rawStageDir = mkdtempSync(path.join(os.tmpdir(), "lowticket-imgs-"));
    const fichasOutDir = path.join(rootDir, "webapp", "public", "assets", "fichas");
    mkdirSync(fichasOutDir, { recursive: true });

    const moduleMap = new Map();
    const cards = [];
    const featuredIndices = selectTenCarouselIndices(rows.length);

    rows.forEach((row, index) => {
      const id = String(row.ID_Ficha || index + 1).padStart(2, "0");
      const moduleId = row.Modulo || "01_modulo";
      if (!moduleMap.has(moduleId)) {
        const modIndex = moduleMap.size;
        moduleMap.set(moduleId, {
          id: moduleId,
          name: formatModuleTitle(moduleId, modIndex),
          shortName: formatThemeTitle(moduleId).split(" ")[0],
          description: `Módulo de inspeção visual: ${formatThemeTitle(moduleId)}`,
        });
      }

      const rawOkName = row.Arquivo_OK;
      const rawDefectName = row.Arquivo_DEFEITO;
      const okSrc = findImageByName(workDir, rawOkName);
      const defectSrc = findImageByName(workDir, rawDefectName);

      if (!okSrc || !defectSrc) {
        throw new Error(`Par de imagens ausente para ficha ${id}: ${rawOkName} / ${rawDefectName}`);
      }

      const okOutBase = `${id}_ok`;
      const defectOutBase = `${id}_defeito`;
      const okStage = path.join(rawStageDir, `${okOutBase}${path.extname(okSrc)}`);
      const defectStage = path.join(rawStageDir, `${defectOutBase}${path.extname(defectSrc)}`);
      writeFileSync(okStage, readFileSync(okSrc));
      writeFileSync(defectStage, readFileSync(defectSrc));

      cards.push({
        id,
        moduleId,
        slug: row.Tema || `ficha_${id}`,
        title: formatThemeTitle(row.Tema || `Ficha ${id}`),
        imageOk: `/assets/fichas/${okOutBase}.webp`,
        imageDefect: `/assets/fichas/${defectOutBase}.webp`,
        arrowTextOk: row.O_Que_Destacar_Na_Seta_OK || "",
        arrowTextDefect: row.O_Que_Destacar_Na_Seta_DEFEITO || "",
        quickTest30s: "Observe os pontos destacados nas setas e execute o teste prático de 30 segundos.",
        severity: index % 3 === 0 ? "Crítico" : index % 2 === 0 ? "Alto" : "Médio",
        estimatedDiscountMin: 500,
        estimatedDiscountMax: 1500,
        featuredForCarousel: featuredIndices.has(index),
      });
    });

    execFileSync(
      "python3",
      [path.join(rootDir, "scripts", "optimize-images.py"), rawStageDir, fichasOutDir, "--max-kb", "120", "--max-width", "1000"],
      { stdio: "inherit" }
    );
    rmSync(rawStageDir, { recursive: true, force: true });

    const deliverablePath = path.join(rootDir, "config", "deliverable.json");
    const existing = JSON.parse(readFileSync(deliverablePath, "utf8"));
    existing.modules = Array.from(moduleMap.values());
    existing.cards = cards;
    writeFileSync(deliverablePath, JSON.stringify(existing, null, 2) + "\n", "utf8");

    console.log(`[import-csv] Concluído! ${cards.length} fichas gravadas em config/deliverable.json`);
  } finally {
    if (tempDir) {
      rmSync(tempDir, { recursive: true, force: true });
    }
  }
}

main();
