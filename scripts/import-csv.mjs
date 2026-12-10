import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const MODULE_META = {
  "01_lataria_estrutura": {
    name: "01 • Lataria e Estrutura",
    shortName: "Lataria",
    description: "Alinhamento de painéis, pontos de solda, selantes, vidros e sinais de batida ou enchente.",
  },
  "02_motor_arrefecimento": {
    name: "02 • Motor e Arrefecimento",
    shortName: "Motor",
    description: "Reservatório, óleo, junta de cabeçote, vazamentos, correias, bateria e maquiagem de cofre.",
  },
  "03_cambio_suspensao_freios": {
    name: "03 • Câmbio, Suspensão e Freios",
    shortName: "Mecânica",
    description: "Pneus, data DOT, discos, coifas, amortecedores, fluidos, buchas e rodas.",
  },
  "04_interior_km_adulterada": {
    name: "04 • Interior e KM Real",
    shortName: "Interior",
    description: "Coerência de desgaste físico com o hodômetro, luzes espias do painel, cintos, teto e ar-condicionado.",
  },
  "05_documentacao_chassi_golpes": {
    name: "05 • Documentos, Chassi e Golpes",
    shortName: "Docs",
    description: "Numeração de chassi e motor, placa Mercosul, CRLV-e, histórico de leilão, ATPV-e e prevenção a golpes.",
  },
};

const CARD_META = {
  "01": ["Parafusos e Dobradiças do Capô", "Passe o dedo nas bordas sextavadas e compare a cor da tinta dos parafusos dos dois lados.", "Crítico", 1200, 3500],
  "02": ["Cordão de Selante das Portas", "Corra a ponta do dedo pela borda interna das 4 portas procurando emendas rígidas ou massa lixada.", "Crítico", 1000, 3000],
  "03": ["Longarina Dianteira e Pontos de Solda", "Com lanterna, olhe as longarinas no cofre comparando simetria e ausência de solda amadora.", "Crítico", 3000, 8000],
  "04": ["Painel Frontal (Minifrente) e Etiquetas", "Observe se a travessa superior mantém etiquetas originais em português e parafusos sem marcas.", "Crítico", 1500, 4000],
  "05": ["Alinhamento entre Capô, Para-lama e Farol", "Corra o olhar pelas frestas dos dois lados do capô com ele fechado para medir uniformidade.", "Alto", 800, 2200],
  "06": ["Assoalho e Caixa de Estepe no Porta-malas", "Peça para levantar o tapete do porta-malas e confira sinais de ondulação, solda ou ferrugem.", "Crítico", 1500, 4500],
  "07": ["Gravação do Chassi (VIS) nos Vidros", "Compare os últimos caracteres gravados nos cantos do para-brisa, vidros laterais e vigia.", "Crítico", 1000, 3000],
  "08": ["Etiqueta de Identificação na Coluna da Porta", "Abra a porta do motorista e do passageiro para conferir se as etiquetas originais estão íntegras.", "Crítico", 1200, 3500],
  "09": ["Faróis: Originalidade, Lente e Umidade", "Compara os dois faróis desligados e acesos; procure marcas da montadora e embaçamento interno.", "Médio", 500, 1500],
  "10": ["Sinal de Enchente nos Trilhos dos Bancos", "Com o celular em lanterna, olhe por baixo dos bancos os trilhos metálicos em busca de ferrugem densa.", "Crítico", 3500, 9000],
  "11": ["Reservatório de Expansão e Fluido de Arrefecimento", "Com o motor frio, observe se há cor rosa/verde limpa ou água marrom enferrujada no tanque.", "Crítico", 1500, 4500],
  "12": ["Óleo na Água e Junta do Cabeçote", "Olhe dentro do gargalo do reservatório frio procurando emulsão cremosa marrom ('café com leite').", "Crítico", 2500, 6500],
  "13": ["Tampa de Óleo: Borra e Carbonização", "Desrosqueie a tampa do óleo com o motor desligado e frio; observe se há crosta seca e espessa.", "Crítico", 2500, 6000],
  "14": ["Vareta de Nível e Aspecto do Óleo do Motor", "Retire a vareta, limpe em papel branco e reintroduza para checar nível entre MIN e MAX e aspecto.", "Alto", 600, 2200],
  "15": ["Vazamentos na Tampa de Válvulas e Bloco", "Ilumine as laterais superiores do motor atrás de óleo escorrendo ou junta suando muito.", "Alto", 500, 1600],
  "16": ["Fumaça e Ponteira do Escapamento", "Passe um lenço na borda fria do escape procurando óleo melado e peça para acelerar levemente.", "Crítico", 2500, 7000],
  "17": ["Correia de Acessórios (Poly-V)", "Observe os sulcos da correia visível com lanterna procurando rachaduras transversais ou desfiamento.", "Médio", 350, 900],
  "18": ["Mangueiras e Abraçadeiras do Radiador", "Aperte suavemente as mangueiras com o motor frio; borracha estufada ou crosta branca indica vazamento.", "Médio", 400, 1200],
  "19": ["Bateria, Polos e Terminais", "Verifique se há pó esverdeado/branco (zinabre) nos terminais e data de fabricação da bateria.", "Médio", 400, 850],
  "20": ["Cofre Lavado com Silicone vs. Poeira Natural", "Desconfie de plásticos e mangueiras extremamente brilhantes — óleo limpo pode estar recém-lavado.", "Alto", 800, 2000],
  "21": ["Desgaste dos Pneus e Sinais de Desalinhamento", "Passe a mão na banda de rodagem dos 4 pneus comparando bordas interna, central e externa.", "Alto", 800, 2400],
  "22": ["Data de Fabricação (DOT) dos Pneus", "Leia os 4 dígitos finais após DOT na lateral do pneu (ex.: 2424 = semana 24 de 2024).", "Alto", 800, 2200],
  "23": ["Disco de Freio: Riscos e Calo na Borda", "Sem tocar em disco quente, observe pelos vãos da roda se há degrau fundo na borda externa.", "Alto", 600, 1600],
  "24": ["Coifa da Homocinética", "Com a roda esterçada ao máximo, observe atrás do cubo se há borracha rasgada espalhando graxa preta.", "Médio", 350, 950],
  "25": ["Amortecedores: Vazamento de Óleo e Batentes", "Olhe dentro da caixa de roda se o corpo do amortecedor está seco ou totalmente melado de óleo.", "Alto", 900, 2200],
  "26": ["Nível e Cor do Fluido de Freio", "Confira o reservatório translúcido perto do hidrovácuo: fluido claro indica manutenção recente.", "Médio", 250, 650],
  "27": ["Fluido do Câmbio Automático (ATF)", "Em carros com vareta ou histórico informado, observe troca de ATF e trancos ao engatar D e R.", "Crítico", 2500, 7500],
  "28": ["Coifa e Folgas da Alavanca (Câmbio Manual)", "Verifique rasgos no couro da base e engate todas as marchas (incluindo Ré) com embreagem acionada.", "Médio", 350, 1200],
  "29": ["Bieletas e Buchas de Suspensão", "Com a roda esterçada, observe borrachas ressecadas ou partidas nos braços e estabilizador.", "Alto", 500, 1500],
  "30": ["Rodas de Liga Leve: Trincas e Amassados", "Confira a borda interna e externa dos 4 aros atrás de amassados, soldas ou trincas.", "Alto", 600, 1800],
  "31": ["Desgaste do Volante vs. Quilometragem", "Observe se o aro superior e esquerdo do volante está liso ou esfarelando frente à KM exibida.", "Alto", 600, 2000],
  "32": ["Borracha dos Pedais vs. KM", "Olhe os cantos dos pedais de freio e embreagem: ranhuras sumidas entregam uso intenso.", "Médio", 400, 1500],
  "33": ["Aba Lateral do Banco do Motorista", "Pressione a espuma lateral esquerda do encosto e do assento buscando afundamento ou costura aberta.", "Médio", 450, 1300],
  "34": ["Manopla do Câmbio e Gravação das Marchas", "Confira se os números das marchas e o revestimento da manopla batem com o uso relatado.", "Médio", 250, 700],
  "35": ["Luzes Espias do Painel na Ignição", "Gire a chave para o primeiro estágio sem dar partida e confirme que ABS, airbag, óleo e injeção acendem.", "Crítico", 1200, 4000],
  "36": ["Etiqueta de Troca de Óleo no Para-brisa", "Confronte a data e quilometragem da etiqueta no vidro com o valor marcado no painel atual.", "Alto", 500, 1800],
  "37": ["Botões dos Vidros Elétricos e Painel", "Teste o sobe/desce de todos os vidros e veja se os ícones estão nítidos ou totalmente apagados.", "Médio", 350, 1000],
  "38": ["Cinto de Segurança: Ano e Sinais de Mofo", "Puxe o cinto até o fim buscando manchas de barro/mofo e confira o ano na etiqueta inferior.", "Crítico", 1500, 5000],
  "39": ["Forro do Teto: Manchas e Descolamento", "Olhe todo o forro atrás de marcas de infiltração ao redor de antenas, colunas ou teto solar.", "Médio", 450, 1400],
  "40": ["Ar-Condicionado: Saída de Ar Frio", "Com o motor ligado, acione A/C no máximo frio por 2 minutos e sinta se as saídas resfriam de fato.", "Alto", 800, 2800],
  "41": ["Gravação do Chassi no Assoalho / Cofre", "Levante a tampa ou carpete indicado no manual e compare cada dígito com o documento sem ferrugem grave.", "Crítico", 2500, 8000],
  "42": ["Numeração do Bloco do Motor", "Com lanterna e espelho se necessário, confira se o número do motor está legível e bate com o CRLV-e.", "Crítico", 2500, 7500],
  "43": ["Placa Mercosul: QR Code e Estado", "Confira leitura nítida do QR Code no canto da placa e integridade das letras e pintura.", "Médio", 300, 600],
  "44": ["Sinais de Carro de Locadora ou Frota", "Procure furos no painel, marcas de adesivos removidos e ausência de acessórios de uso particular.", "Alto", 1200, 3500],
  "45": ["CRLV-e e Campo de Observações (Sinistro / Gás)", "Leia todas as linhas do campo Observações do CRLV-e em busca de 'sinistro', 'leilão' ou 'remarcado'.", "Crítico", 3000, 10000],
  "46": ["Consulta Prévia de Leilão, Sinistro e Débitos", "Nunca feche sem conferir histórico completo de leilão, sinistro, roubo/furto, multas e gravame.", "Crítico", 2500, 9000],
  "47": ["Transferência Digital ATPV-e / RENAVE (CDT)", "Confirme se a venda será feita pelo aplicativo Carteira Digital de Trânsito ou cartório com firma aberta.", "Crítico", 1500, 5000],
  "48": ["Prevenção ao Golpe do Falso Intermediário", "Só transfira valores (Pix/TED) para a conta bancária no mesmo CPF/CNPJ do proprietário legal do veículo.", "Crítico", 5000, 20000],
  "49": ["Manual Carimbado e Chave Reserva", "Confirme os carimbos de revisão no manual original e teste o acionamento da chave reserva no carro.", "Alto", 500, 1400],
  "50": ["Estepe, Macaco, Chave de Roda e Triângulo", "Confirme no porta-malas a presença e o estado completo do conjunto obrigatório de emergência.", "Médio", 400, 1100],
};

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

function cleanArrowText(text) {
  return String(text || "")
    .replace(/\s*\(abaixo do ideal:[^)]*\)/gi, "")
    .replace(/\s*\(recorte do cord[aã]o\)/gi, "")
    .replace(/\s{2,}/g, " ")
    .trim();
}

function formatModuleTitle(moduleKey, index) {
  if (MODULE_META[moduleKey]) return MODULE_META[moduleKey].name;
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
      const preview = readFileSync(triagePath, "utf8").split(/\r?\n/).slice(0, 12).join("\n");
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
    rmSync(fichasOutDir, { recursive: true, force: true });
    mkdirSync(fichasOutDir, { recursive: true });

    const moduleMap = new Map();
    const cards = [];
    const featuredIndices = selectTenCarouselIndices(rows.length);

    rows.forEach((row, index) => {
      const id = String(row.ID_Ficha || index + 1).padStart(2, "0");
      const moduleId = row.Modulo || "01_modulo";
      if (!moduleMap.has(moduleId)) {
        const modIndex = moduleMap.size;
        const mMeta = MODULE_META[moduleId];
        moduleMap.set(moduleId, {
          id: moduleId,
          name: formatModuleTitle(moduleId, modIndex),
          shortName: mMeta ? mMeta.shortName : formatThemeTitle(moduleId).split(" ")[0],
          description: mMeta ? mMeta.description : `Módulo de inspeção visual: ${formatThemeTitle(moduleId)}`,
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

      const meta = CARD_META[id];
      const title = meta ? meta[0] : formatThemeTitle(row.Tema || `Ficha ${id}`);
      const quickTest30s = meta
        ? meta[1]
        : "Compare os pontos destacados nas setas e verifique o estado real no veículo.";
      const severity = meta ? meta[2] : index % 3 === 0 ? "Crítico" : index % 2 === 0 ? "Alto" : "Médio";
      const estimatedDiscountMin = meta ? meta[3] : 500;
      const estimatedDiscountMax = meta ? meta[4] : 1500;

      cards.push({
        id,
        moduleId,
        slug: row.Tema || `ficha_${id}`,
        title,
        imageOk: `/assets/fichas/${okOutBase}.webp`,
        imageDefect: `/assets/fichas/${defectOutBase}.webp`,
        arrowTextOk: cleanArrowText(row.O_Que_Destacar_Na_Seta_OK),
        arrowTextDefect: cleanArrowText(row.O_Que_Destacar_Na_Seta_DEFEITO),
        quickTest30s,
        severity,
        estimatedDiscountMin,
        estimatedDiscountMax,
        featuredForCarousel: featuredIndices.has(index),
      });
    });

    execFileSync(
      "python3",
      [
        path.join(rootDir, "scripts", "optimize-images.py"),
        rawStageDir,
        fichasOutDir,
        "--max-kb",
        "100",
        "--max-width",
        "960",
        "--min-quality",
        "75",
      ],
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
