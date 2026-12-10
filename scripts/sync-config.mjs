import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const configDir = path.join(rootDir, "config");

const configFiles = ["theme.json", "offer.json", "sales-page.json", "deliverable.json"];

function readJson(filePath) {
  return JSON.parse(readFileSync(filePath, "utf8"));
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function normalizeSiteUrl(raw) {
  const trimmed = String(raw || "").trim().replace(/\/+$/, "");
  if (!trimmed || trimmed.includes("seu-dominio")) return "";
  if (trimmed.startsWith("http://")) {
    return "https://" + trimmed.slice("http://".length);
  }
  return /^https:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function isCheckoutConfigured(url) {
  const trimmed = String(url || "").trim();
  return /^https?:\/\//i.test(trimmed) && !trimmed.includes("LINK_CHECKOUT");
}

function copyConfigsToTarget(targetConfigDir) {
  mkdirSync(targetConfigDir, { recursive: true });
  for (const file of configFiles) {
    copyFileSync(path.join(configDir, file), path.join(targetConfigDir, file));
  }
}

function renderSalesIndexHtml(theme, offer, salesPage) {
  const siteUrl = normalizeSiteUrl(offer.tracking?.siteUrl);
  const heroImagePath = salesPage.hero.mockupImage;
  const heroImageUrl = siteUrl ? `${siteUrl}${heroImagePath}` : heroImagePath;

  const checkoutReady =
    isCheckoutConfigured(offer.checkoutLinks?.basic) &&
    isCheckoutConfigured(offer.checkoutLinks?.complete);

  const basicOfferSchema = {
    "@type": "Offer",
    name: salesPage.pricing.basic.name,
    description: salesPage.pricing.basic.subtitle,
    price: offer.prices.basicNumeric,
    priceCurrency: "BRL",
    availability: "https://schema.org/InStock",
    ...(siteUrl ? { url: `${siteUrl}/#planos` } : {}),
  };

  const completeOfferSchema = {
    "@type": "Offer",
    name: salesPage.pricing.complete.name,
    description: salesPage.pricing.complete.subtitle,
    price: offer.prices.completeNumeric,
    priceCurrency: "BRL",
    availability: "https://schema.org/InStock",
    ...(siteUrl ? { url: `${siteUrl}/#planos` } : {}),
  };

  const productSchema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: offer.productName,
    image: heroImageUrl,
    description: salesPage.seo.description,
    brand: { "@type": "Brand", name: salesPage.seo.brandName },
    category: salesPage.seo.category,
    offers: [basicOfferSchema, completeOfferSchema],
  };

  const faqSchema = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: salesPage.faq.items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };

  const utmUrl = (offer.tracking?.utmScriptUrl || "").trim();
  const pixelUrl = (offer.tracking?.pixelScriptUrl || "").trim();
  const isRealUtm = /^https?:\/\//i.test(utmUrl) && !utmUrl.includes("SEU_");
  const isRealPixel = /^https?:\/\//i.test(pixelUrl) && !pixelUrl.includes("SEU_PIXEL_ID_AQUI");

  const trackingLines = [];
  if (isRealUtm) {
    trackingLines.push(`    <script src="${escapeHtml(utmUrl)}" async></script>`);
  }
  if (isRealPixel) {
    trackingLines.push(`    <script src="${escapeHtml(pixelUrl)}" async></script>`);
  }

  const headExtraLines = [];
  if (!checkoutReady) {
    headExtraLines.push(`    <meta name="robots" content="noindex, nofollow" />`);
  }
  if (siteUrl) {
    headExtraLines.push(`    <link rel="canonical" href="${escapeHtml(siteUrl)}/" />`);
    headExtraLines.push(`    <meta property="og:url" content="${escapeHtml(siteUrl)}/" />`);
  }

  const fontsUrl =
    theme.fonts?.googleFontsUrl ||
    "https://fonts.googleapis.com/css2?family=Archivo+Black&family=Inter:wght@400;500;600;700;800;900&display=swap";

  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${escapeHtml(salesPage.seo.title)}</title>
    <meta name="description" content="${escapeHtml(salesPage.seo.description)}" />
${headExtraLines.join("\n")}${headExtraLines.length ? "\n" : ""}    <link rel="preload" as="image" href="${escapeHtml(heroImagePath)}" fetchpriority="high" />
    <meta property="og:type" content="website" />
    <meta property="og:locale" content="pt_BR" />
    <meta property="og:title" content="${escapeHtml(salesPage.seo.title)}" />
    <meta property="og:description" content="${escapeHtml(salesPage.seo.description)}" />
    <meta property="og:image" content="${escapeHtml(heroImageUrl)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${escapeHtml(salesPage.seo.title)}" />
    <meta name="twitter:description" content="${escapeHtml(salesPage.seo.description)}" />
    <meta name="twitter:image" content="${escapeHtml(heroImageUrl)}" />
    <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='${encodeURIComponent(theme.colors.primary)}'/%3E%3Cpath d='M18 33l9 9 19-20' fill='none' stroke='%23F4B544' stroke-width='7' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="${escapeHtml(fontsUrl)}" rel="stylesheet" />
    <script type="application/ld+json">
${JSON.stringify(productSchema, null, 2)}
    </script>
    <script type="application/ld+json">
${JSON.stringify(faqSchema, null, 2)}
    </script>
${trackingLines.join("\n")}${trackingLines.length ? "\n" : ""}  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`;
}

function renderWebAppIndexHtml(theme, deliverable) {
  const fontsUrl =
    theme.fonts?.googleFontsUrl ||
    "https://fonts.googleapis.com/css2?family=Archivo+Black&family=Inter:wght@400;500;600;700;800;900&display=swap";

  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <title>${escapeHtml(deliverable.productTitle)} — Guia Digital</title>
    <meta name="description" content="${escapeHtml(deliverable.productSubtitle)}" />
    <meta name="theme-color" content="${escapeHtml(theme.colors.primary)}" />
    <link rel="icon" type="image/svg+xml" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='14' fill='${encodeURIComponent(theme.colors.primary)}'/%3E%3Cpath d='M18 33l9 9 19-20' fill='none' stroke='%2310B981' stroke-width='7' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E" />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="${escapeHtml(fontsUrl)}" rel="stylesheet" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`;
}

function main() {
  const theme = readJson(path.join(configDir, "theme.json"));
  const offer = readJson(path.join(configDir, "offer.json"));
  const salesPage = readJson(path.join(configDir, "sales-page.json"));
  const deliverable = readJson(path.join(configDir, "deliverable.json"));

  copyConfigsToTarget(path.join(rootDir, "pagina-vendas", "src", "config"));
  copyConfigsToTarget(path.join(rootDir, "webapp", "src", "config"));

  writeFileSync(
    path.join(rootDir, "pagina-vendas", "index.html"),
    renderSalesIndexHtml(theme, offer, salesPage),
    "utf8"
  );
  writeFileSync(
    path.join(rootDir, "webapp", "index.html"),
    renderWebAppIndexHtml(theme, deliverable),
    "utf8"
  );

  console.log("[sync-config] Sincronizado config/*.json -> pagina-vendas/ e webapp/");
}

main();
