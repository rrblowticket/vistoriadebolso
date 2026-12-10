import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const salesRoot = path.resolve(__dirname, "..");
const repoRoot = path.resolve(salesRoot, "..");

const offer = JSON.parse(readFileSync(path.join(repoRoot, "config", "offer.json"), "utf8"));
const salesPage = JSON.parse(readFileSync(path.join(repoRoot, "config", "sales-page.json"), "utf8"));
const html = readFileSync(path.join(salesRoot, "index.html"), "utf8");
const pricingSource = readFileSync(path.join(salesRoot, "src", "components", "PricingSection.tsx"), "utf8");

function readAllSrcFiles(dir) {
  const out = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...readAllSrcFiles(full));
    } else if (/\.(ts|tsx|css)$/i.test(entry.name)) {
      out.push({ path: full, content: readFileSync(full, "utf8") });
    }
  }
  return out;
}

test("Checkout links have all 4 placeholders, prices are R$ 17,90 / R$ 29,90 / R$ 21,90, and no UTMs", () => {
  assert.deepEqual(Object.keys(offer.checkoutLinks).sort(), [
    "basic",
    "complete",
    "exitComplete",
    "upsellComplete",
  ]);
  for (const url of Object.values(offer.checkoutLinks)) {
    assert.ok(String(url).startsWith("LINK_CHECKOUT_"), `Checkout deve permanecer como placeholder: ${url}`);
    assert.ok(!String(url).toLowerCase().includes("utm_"), `URL não deve conter utm_: ${url}`);
    assert.ok(!String(url).includes("cakto.com.br"), `URL antiga encontrada: ${url}`);
  }
  assert.equal(offer.prices.basicCurrent, "R$ 17,90");
  assert.equal(offer.prices.completeCurrent, "R$ 29,90");
  assert.equal(offer.prices.upsellComplete, "R$ 21,90");
  assert.equal(offer.prices.exitComplete, "R$ 21,90");
});

test("New 4 bonuses align with images, alt text, PricingSection, comparison table, and modals", () => {
  assert.equal(offer.bonusesIncludedByPlan.basic, false);
  assert.equal(offer.bonusesIncludedByPlan.complete, true);
  assert.ok(pricingSource.includes("bonusesIncludedByPlan.basic"));
  assert.ok(pricingSource.includes("bonusesIncludedByPlan.complete"));
  assert.ok(pricingSource.includes("comparisonRows"));

  const expectedBonuses = [
    {
      number: 1,
      title: "Antes de Escolher o Modelo",
      subtitle: "Pesquise o carro além da aparência.",
      image: "/images/01-bonus-antes-de-escolher-o-modelo.webp",
      alt: "Bônus 1: Antes de Escolher o Modelo, do Vistoria de Bolso.",
    },
    {
      number: 2,
      title: "Não Seja Enrolado na Oficina",
      subtitle: "Entenda a avaliação e o orçamento.",
      image: "/images/02-bonus-nao-seja-enrolado-na-oficina.webp",
      alt: "Bônus 2: Não Seja Enrolado na Oficina, do Vistoria de Bolso.",
    },
    {
      number: 3,
      title: "Comprei e Deu Problema",
      subtitle: "Seus primeiros passos.",
      image: "/images/03-bonus-comprei-e-deu-problema.webp",
      alt: "Bônus 3: Comprei e Deu Problema, do Vistoria de Bolso.",
    },
    {
      number: 4,
      title: "Seguro sem Surpresa",
      subtitle: "Compare antes de contratar.",
      image: "/images/04-bonus-seguro-sem-surpresa.webp",
      alt: "Bônus 4: Seguro sem Surpresa, do Vistoria de Bolso.",
    },
  ];

  assert.equal(salesPage.bonusSection.eyebrow, "EXCLUSIVOS DO PLANO COMPLETO");
  assert.equal(salesPage.bonusSection.items.length, 4);
  for (let i = 0; i < 4; i++) {
    const actual = salesPage.bonusSection.items[i];
    const exp = expectedBonuses[i];
    assert.equal(actual.number, exp.number);
    assert.equal(actual.title, exp.title);
    assert.equal(actual.subtitle, exp.subtitle);
    assert.equal(actual.image, exp.image);
    assert.equal(actual.alt, exp.alt);
    assert.equal(actual.value, "");
  }

  for (let old = 1; old <= 6; old++) {
    assert.ok(!existsSync(path.join(salesRoot, "public", "images", `bonus-${old}.webp`)), `Arquivo antigo bonus-${old}.webp não deve existir`);
  }

  const basicBlob = JSON.stringify(salesPage.pricing.basic);
  assert.ok(!/58\s*p[aá]ginas/i.test(basicBlob), "Plano básico não pode mencionar 58 páginas");
  assert.ok(/58\s*p[aá]ginas/i.test(JSON.stringify(salesPage.pricing.complete)), "Plano completo deve mencionar 58 páginas");
  assert.ok(/58\s*p[aá]ginas/i.test(salesPage.upsellModal.sublabel), "UpsellModal deve mencionar 58 páginas");
  assert.ok(/58\s*p[aá]ginas/i.test(salesPage.exitOfferModal.sublabel), "ExitOfferModal deve mencionar 58 páginas");
  assert.equal(salesPage.pricing.comparisonRows.filter((r) => r.exclusiveComplete).length, 5);
});

test("index.html JSON-LD prices, preload, robots, and zero tracking rules are respected", () => {
  const matches = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  assert.ok(matches.length >= 2, "Product and FAQPage JSON-LD blocks must exist");
  const productSchema = JSON.parse(matches[0][1]);
  const faqSchema = JSON.parse(matches[1][1]);
  const basicOffer = productSchema.offers.find((o) => o.name === salesPage.pricing.basic.name);
  const completeOffer = productSchema.offers.find((o) => o.name === salesPage.pricing.complete.name);
  assert.equal(basicOffer?.price, offer.prices.basicNumeric);
  assert.equal(completeOffer?.price, offer.prices.completeNumeric);
  assert.equal(faqSchema.mainEntity.length, salesPage.faq.items.length);

  assert.ok(!html.includes("seu-dominio.vercel.app"), "Domínio fictício não deve aparecer no index.html");
  assert.ok(!html.includes("21.90"), "Oferta de popup de 21.90 não deve ser anunciada no JSON-LD público");
  assert.ok(!html.match(/utmify|utm-script\.js|pixel\.js|fec7629e/i), "Nenhum script tracking externo não autorizado deve estar ativo");
  assert.ok(html.includes('name="robots" content="noindex, nofollow"'), "Prévia sem checkout ativo deve conter noindex");
  assert.ok(html.includes('<link rel="preload" as="image" href="/images/hero-mockup.webp"'), "Preload da imagem Hero deve existir");
  assert.ok(!/data:image\/(?:png|jpeg|webp);base64,/i.test(html), "Não usar imagens raster base64 no index.html");
});

test("All referenced images exist, every .webp is under 120KB, and dimensions/RGBA alpha match contract", () => {
  const referenced = [
    salesPage.hero.mockupImage,
    salesPage.packageSection.mockupImage,
    salesPage.pricing.complete.mockupImage,
    ...salesPage.carousel.items.map((i) => i.image),
    ...salesPage.bonusSection.items.map((b) => b.image),
  ];

  for (const rel of referenced) {
    const abs = path.join(salesRoot, "public", rel.replace(/^\/+/, ""));
    assert.ok(existsSync(abs), `Imagem referenciada ausente: ${abs}`);
  }

  const checkDirWebp = (dir) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        checkDirWebp(full);
      } else if (entry.name.toLowerCase().endsWith(".webp")) {
        const size = statSync(full).size;
        assert.ok(size < 120 * 1024, `${full} excedeu 122.880 bytes (${size} bytes)`);
      }
    }
  };

  checkDirWebp(path.join(salesRoot, "public", "images"));
  checkDirWebp(path.join(repoRoot, "carrossel_pagina"));

  const pyCheck = `
from pathlib import Path
from PIL import Image

root = Path(${JSON.stringify(repoRoot)})
expected_mockups = {
    "pagina-vendas/public/images/hero-mockup.webp": (1000, 1000),
    "pagina-vendas/public/images/package-mockup.webp": (900, 900),
    "pagina-vendas/public/images/01-bonus-antes-de-escolher-o-modelo.webp": (1024, 1024),
    "pagina-vendas/public/images/02-bonus-nao-seja-enrolado-na-oficina.webp": (1024, 1024),
    "pagina-vendas/public/images/03-bonus-comprei-e-deu-problema.webp": (1024, 1024),
    "pagina-vendas/public/images/04-bonus-seguro-sem-surpresa.webp": (1024, 1024),
}
for rel, (ew, eh) in expected_mockups.items():
    with Image.open(root / rel) as im:
        assert im.size == (ew, eh), f"{rel} size {im.size} != {(ew, eh)}"
        assert "A" in im.getbands(), f"{rel} sem canal alpha"
        a = im.getchannel("A")
        assert a.getpixel((0, 0)) <= 10 and a.getpixel((ew - 1, eh - 1)) <= 10, f"{rel} cantos opacos"

for i in range(1, 11):
    name = f"ficha-{i:02d}.webp"
    for folder in ("carrossel_pagina", "pagina-vendas/public/images/carousel"):
        with Image.open(root / folder / name) as im:
            assert im.size == (900, 1200), f"{folder}/{name} size {im.size} != (900, 1200)"
`;
  execFileSync("python3", ["-c", pyCheck], { stdio: "inherit" });
});

test("All 10 carousel cards match identically in carrossel_pagina/ and pagina-vendas/public/images/carousel/", () => {
  for (let i = 1; i <= 10; i++) {
    const name = `ficha-${String(i).padStart(2, "0")}.webp`;
    const p1 = path.join(repoRoot, "carrossel_pagina", name);
    const p2 = path.join(salesRoot, "public", "images", "carousel", name);
    assert.ok(existsSync(p1), `Faltando ${name} em carrossel_pagina/`);
    assert.ok(existsSync(p2), `Faltando ${name} em pagina-vendas/public/images/carousel/`);
    assert.ok(readFileSync(p1).equals(readFileSync(p2)), `${name} diverge entre carrossel_pagina/ e public/images/carousel/`);
  }
});

test("Zero legacy bonus/claim terms remain, single H1 exists, and no back-button hijacking", () => {
  assert.equal(salesPage.guarantee.badgeDays, "30 DIAS");
  assert.equal(salesPage.announcementBar.showDate, false);
  assert.ok(offer.campaign && typeof offer.campaign.painDurationMinutes === "number");
  assert.ok(salesPage.packageSection.items.includes("Leia o material em PDF no celular ou no computador."));
  assert.ok(salesPage.packageSection.items.includes("Sua compra tem garantia de 30 dias."));

  const forbidden = [
    /consulta\s*digital/i,
    /checklist\s*preench[ií]vel/i,
    /roteiro\s*de\s*visita/i,
    /folha\s*para\s*(?:levar\s*ao\s*)?profissional/i,
    /fonte\s*edit[aá]vel/i,
    /autom[aá]tico\s*usado\s*sem\s*mist[eé]rio/i,
    /47\s*pontos/i,
    /52\s*p[aá]ginas/i,
    /15\s*dias/i,
    /15\s*minutos/i,
    /50\s*fichas/i,
    /100\s*imagens/i,
    /30\s*segundos/i,
    /100x/i,
    /zero\s*risco/i,
  ];
  const jsonText = readFileSync(path.join(repoRoot, "config", "sales-page.json"), "utf8");
  for (const rx of forbidden) {
    assert.ok(!rx.test(jsonText), `Termo antigo/proibido encontrado em sales-page.json: ${rx}`);
    assert.ok(!rx.test(html), `Termo antigo/proibido encontrado em index.html: ${rx}`);
  }

  const srcFiles = readAllSrcFiles(path.join(salesRoot, "src"));
  let h1Count = 0;
  for (const f of srcFiles) {
    assert.ok(!f.content.includes("history.pushState"), `Proibido manipular history.pushState em ${f.path}`);
    assert.ok(!f.content.includes("popstate"), `Proibido interceptar popstate em ${f.path}`);
    assert.ok(!f.content.includes("Placeholder ativo"), `Mensagem de dev exposta em ${f.path}`);
    assert.ok(!/data:image\/(?:png|jpeg|webp);base64,/i.test(f.content), `Proibida imagem raster base64 em ${f.path}`);
    h1Count += (f.content.match(/<h1[\s>]/g) || []).length;
  }
  assert.equal(h1Count, 1, `Deve existir exatamente um <h1> em src/, encontrado: ${h1Count}`);
});
