# Vistoria de Bolso — Página de Vendas

Página de vendas 1:1 do produto **Vistoria de Bolso — Guia visual do comprador de carro usado**, adaptada a partir do repositório mestre `rrblowticket/template-lowticket` sem alterar o template original.

Inclui a estrutura de conversão em 12 blocos (`pagina-vendas/`), 10 fichas visuais reais em `900×1200` extraídas do manual PDF (`carrossel_pagina/` e `pagina-vendas/public/images/carousel/`), 6 mockups transparentes em `.webp` RGBA `< 120 KB` (capa principal, composição do Plano Completo e as 4 novas capas de bônus), tabela comparativa dos planos e testes automatizados de integridade/CRO.

---

## Estrutura dos Planos e Bônus

- **Plano Básico (`R$ 17,90`):** somente o manual visual **Vistoria de Bolso** (28 verificações práticas para comprador leigo, garantia de 30 dias). Não inclui os quatro bônus.
- **Plano Completo (`R$ 29,90`):** manual visual + os **4 novos bônus** incorporados em um **único PDF de 58 páginas**, com seções identificadas e índice clicável (garantia de 30 dias):
  1. **Antes de Escolher o Modelo** — Pesquise o carro além da aparência (`01-bonus-antes-de-escolher-o-modelo.webp`)
  2. **Não Seja Enrolado na Oficina** — Entenda a avaliação e o orçamento (`02-bonus-nao-seja-enrolado-na-oficina.webp`)
  3. **Comprei e Deu Problema** — Seus primeiros passos (`03-bonus-comprei-e-deu-problema.webp`)
  4. **Seguro sem Surpresa** — Compare antes de contratar (`04-bonus-seguro-sem-surpresa.webp`)
- **Upsell / Oferta de Saída:** condição total de **`R$ 21,90`** para o Plano Completo (sem acréscimo pelos bônus e sem sequestro do botão Voltar do navegador).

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

# 5. Executar bateria de testes (contrato, novos bônus, CRO, assets e segurança)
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
   - Enquanto `"mode": "preview"`, os cronômetros usam contagem de visualização local. Para campanha comercial com data limite real, altere para `"mode": "real"` e informe `"deadlineIso"` em ISO-8601 com fuso (`-03:00`).
3. **Domínio Canônico e Indexação (`config/offer.json -> tracking.siteUrl`)**:
   - Enquanto os links de checkout contiverem `LINK_CHECKOUT_*`, `scripts/sync-config.mjs` mantém `<meta name="robots" content="noindex, nofollow" />` em `pagina-vendas/index.html`.
4. **Área de Membros (Plano Completo)**:
   - O arquivo entregue no Plano Completo reúne o manual e os quatro bônus em um **PDF único de 58 páginas com índice clicável** (veja resumo em `docs/PASSO_A_PASSO_KIT_COMPLETO.md`).
