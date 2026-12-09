# Vistoria de Bolso — Página de Vendas

Página de vendas 1:1 do produto **Vistoria de Bolso — Guia visual do comprador de carro usado**, adaptada a partir do repositório mestre `rrblowticket/template-lowticket` sem alterar o template original.

Inclui a estrutura de conversão em 12 blocos (`pagina-vendas/`), 10 fichas visuais reais em `900×1200` extraídas do manual PDF (`carrossel_pagina/` e `pagina-vendas/public/images/carousel/`), 6 mockups transparentes em `.webp` RGBA `< 120 KB`, testes automatizados de integridade/CRO e guia de uso pós-compra para área de membros (`docs/PASSO_A_PASSO_KIT_COMPLETO.md`).

---

## Estrutura do Projeto

```text
vistoriadebolso/
├── config/
│   ├── theme.json            # Paleta ACO (#146348, #152126, #F4B544, #F6F7F3) e tipografia
│   ├── offer.json            # Planos, preços, slots de checkout, campanha e tracking
│   ├── sales-page.json       # Copy completa dos 12 blocos, 4 bônus, modais e SEO
│   ├── carousel-cards.json   # Manifesto real das 10 páginas extraídas do manual PDF
│   └── deliverable.json      # Metadados do entregável alinhados ao produto
├── docs/
│   └── PASSO_A_PASSO_KIT_COMPLETO.md  # Texto da área de membros (Plano Completo)
├── pagina-vendas/            # App Vite + React + TypeScript + Tailwind
│   ├── public/images/        # 6 mockups .webp RGBA + 10 fichas do carrossel (< 120 KB)
│   └── tests/validate.test.mjs
├── scripts/
│   ├── sync-config.mjs       # Sincroniza config/*.json e atualiza pagina-vendas/index.html
│   ├── prepare-mockups.py    # Remove fundo externo e gera os 6 mockups .webp RGBA
│   ├── optimize-images.py    # Utilitário geral de otimização .webp (< 120 KB)
│   └── generate-carousel.py  # Extrai fotos do PDF e renderiza as 10 fichas 900×1200 via Playwright
├── carrossel_pagina/         # Cópia de distribuição das 10 fichas .webp (900×1200)
├── sources/                  # Ativos brutos (NÃO servidos no build nem em public/)
│   ├── 01_Manual_Visual_Vistoria_de_Bolso_v2.pdf
│   ├── banco_imagens_vistoria.zip
│   └── mockups/
├── package.json
└── vercel.json               # Configuração de build/deploy na raiz para Vercel
```

---

## Comandos Principais

```bash
# 1. Instalar dependências da página de vendas (primeira vez)
npm --prefix pagina-vendas install

# 2. Regerar os 6 mockups RGBA (< 120 KB) a partir de sources/mockups/
npm run prepare:mockups

# 3. Regerar as 10 fichas do carrossel (900×1200) a partir do manual PDF
npm run generate:carousel

# 4. Sincronizar configs e metadados HTML
npm run sync

# 5. Executar bateria de testes (15 suítes de contrato, CRO, assets e segurança)
npm test

# 6. Gerar build de produção (pagina-vendas/dist)
npm run build:sales
```

---

## Ativação Comercial Antes de Veicular Tráfego

Antes de publicar anúncios ou liberar o domínio em produção, revise `config/offer.json` e `config/sales-page.json`:

1. **Links de Checkout (`config/offer.json -> checkoutLinks`)**:
   - Substitua `LINK_CHECKOUT_BASICO` (`R$ 17,90`), `LINK_CHECKOUT_COMPLETO` (`R$ 29,90`), `LINK_CHECKOUT_UPSELL` (`R$ 21,90`) e `LINK_CHECKOUT_EXIT` (`R$ 21,90`) pelas URLs reais da Hotmart.
2. **Prazo da Campanha (`config/offer.json -> campaign`)**:
   - Enquanto `"mode": "preview"`, os cronômetros usam contagem de visualização local (sem prazo de expiração real no servidor). Para campanha comercial com data limite real, altere para `"mode": "real"` e informe `"deadlineIso"` em ISO-8601 com fuso (`-03:00`).
3. **Domínio Canônico e Indexação (`config/offer.json -> tracking.siteUrl` / `config/sales-page.json -> seo.siteUrl`)**:
   - Enquanto os links de checkout contiverem `LINK_CHECKOUT_*`, `scripts/sync-config.mjs` mantém `<meta name="robots" content="noindex, nofollow" />` em `pagina-vendas/index.html`. Ao configurar os checkouts reais e `siteUrl`, rode `npm run sync` e `npm run build:sales`.
4. **Tracking (`config/offer.json -> tracking`)**:
   - `utmScriptUrl` e `pixelScriptUrl` vêm vazios por padrão (nenhum script externo ativo). Preencha quando quiser injetar UTM e Pixel no build via `npm run sync`.
5. **Área de Membros (Plano Completo)**:
   - Insira o conteúdo de `docs/PASSO_A_PASSO_KIT_COMPLETO.md` na área de membros junto ao PDF principal e aos 4 bônus.

---

## Deploy na Vercel

O arquivo `vercel.json` na raiz já configura o projeto para deploy direto:
- **Install Command:** `npm --prefix pagina-vendas install`
- **Build Command:** `npm run build:sales`
- **Output Directory:** `pagina-vendas/dist`

Os arquivos originais em `sources/` permanecem fora de `pagina-vendas/public/` e **não** entram em `pagina-vendas/dist/`. Caso o repositório esteja público no GitHub e você não queira expor os arquivos fonte do manual em `sources/`, recomenda-se alterar a visibilidade do repositório `rrblowticket/vistoriadebolso` para **Private** antes ou após conectar na Vercel.
