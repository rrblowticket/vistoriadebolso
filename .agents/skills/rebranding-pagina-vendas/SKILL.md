---
name: rebranding-pagina-vendas
description: Adapta a página de vendas modelo do repositório rrblowticket/template-lowticket (ou um .zip clonado) com nova Concepção ACO, copy aprovada linha a linha, imagens .webp < 120KB, carrossel de 10 fichas sem corte e links Hotmart prontos para deploy na Vercel.
---

# SKILL: CLONAGEM, REBRANDING E OTIMIZAÇÃO DE PÁGINA DE VENDAS

## Objetivo
Receber o `.zip` de uma página de vendas clonada (`Save a website to ZIP`) — ou partir do template `rrblowticket/template-lowticket` (`pagina-vendas/`) —, a Concepção ACO, a Copy Aprovada e a pasta de Mockups/Carrossel, e transformar o código em uma nova página de vendas ultra-rápida pronta para deploy na Vercel.

## Regras Rígidas de Execução
1. **Substituição da Copy (Zero Alucinação):** Substitua linha por linha a copy original da página clonada (ou `config/sales-page.json`) pela nova copy fornecida. Não resuma, não invente blocos extras e mantenha exatamente a mesma estrutura de conversão dos 12 blocos protegidos em `DESIGN_RULES.md` (Barra de Anúncio, Hero, Carrossel Duplo, Benefícios das Fichas, Faixa de Dor + Timer 15min, Para Quem É, Tudo o Que Vai Receber, 6 Bônus, Tabela de 2 Planos, Garantia 15 Dias, FAQ e Rodapé), além dos modais CRO (`UpsellModal`, `ExitOfferModal` e `ScrollOfferNudge`).
2. **Rebranding Visual:** Adapte as cores CSS em `config/theme.json` (fundos, botões, gradientes e badges) para a paleta da nova Concepção ACO, mantendo o contraste e a hierarquia visual da página original.
3. **Otimização Automática de Imagens (Substitui Squoosh/BigConvert):**
   - Processe todas as imagens novas (Mockup Principal, Mockups dos Bônus, Composição Final e as 10 imagens do Carrossel) via script local (`python3 scripts/optimize-images.py <entrada> <saida> --max-kb 120`), redimensionando e convertendo todas para `.webp` leve (`< 120KB` por imagem) preservando transparência onde houver.
4. **Carrossel da Dobra 2:** Remova todas as imagens antigas do carrossel e insira exatamente as 10 novas imagens fornecidas (`pagina-vendas/public/images/carousel/ficha-01.webp` .. `ficha-10.webp`), exibidas com `object-contain` sem cortes que escondam texto e com modal de zoom ao clicar.
5. **Preparação de Checkout e Validação:** Deixe os botões dos Planos Básico e Completo (mais Upsell e Exit Offer) apontando para variáveis/links claros em `config/offer.json` (`LINK_CHECKOUT_BASICO`, `LINK_CHECKOUT_COMPLETO`, `LINK_CHECKOUT_UPSELL`, `LINK_CHECKOUT_EXIT`) sem `utm_` embutida, configure `rrbfyutm` se aplicável, rode `npm run sync`, `npm run build:sales` e `npm test`.
