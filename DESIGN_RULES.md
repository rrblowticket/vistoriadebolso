# Regras de Design e Estrutura — Template Low-Ticket

Este documento protege a arquitetura de conversão do template reutilizável (`pagina-vendas` + `webapp` + `carrossel_pagina` + `entregavel_final.pdf`).

## 1. Estrutura Protegida dos 12 Blocos (Página de Vendas)

A ordem e a função de conversão dos 12 blocos da página de vendas seguem fielmente o modelo validado:

1. `AnnouncementBar` — Faixa de urgência no topo com data dinâmica (`DD/MM/YYYY`)
2. `HeroSection` — Selo de segurança + Headline `Archivo Black` + Subheadline + Mockup Principal + Parágrafo + 3 Checks + CTA + Nota de entrega
3. `CarouselSection` (`#demo-carousel`) — Carrossel infinito duplo em sentidos opostos (`object-contain`, sem cortar texto) com modal de zoom ao clicar
4. `FeaturesSection` — 5 diferenciais visuais em cards brancos de alta legibilidade
5. `PainTimerSection` — Faixa de dor amplificada + cronômetro regressivo de 15 minutos + CTA
6. `IdealForYouSection` — Grid de 6 benefícios para quem é o material
7. `PackageSection` — Card destaque com selo `ACESSO IMEDIATO`, mockup do pacote e 10 itens
8. `BonusSection` — Grid dos 6 bônus exclusivos com valor ancorado (`R$27` -> `GRÁTIS`)
9. `PricingSection` (`#planos`) — 2 planos (Básico e Completo), selos de oferta, callout de ROI e selo de segurança
10. `GuaranteeSection` — Garantia de 15 dias com selo dourado
11. `FAQSection` — Perguntas frequentes acessíveis em `<details>`
12. `Footer` — Copyright e aviso legal padrão

## 2. Regras Rígidas de Rebranding e Execução

- **Zero Alucinação na Copy:** Substitua linha por linha em `config/sales-page.json` sem inventar blocos extras e sem resumir itens de bônus ou garantia.
- **Paleta via Tokens (`config/theme.json`):** Nunca hardcode cores soltas de produtos antigos; atualize apenas `config/theme.json` e rode `npm run sync`.
- **Otimização Obrigatória de Imagens (`.webp` < 120KB):** Toda imagem nova da página de vendas, mockups e carrossel deve ser processada via `scripts/optimize-images.py` e ficar estritamente abaixo de `120KB` preservando transparência onde houver.
- **Carrossel Sem Corte de Texto:** As 10 imagens do carrossel (proporção 3:4) devem ser exibidas com `object-contain` para não cortar setas nem legendas.
- **Fluxo CRO Protegido:**
  - `Plano Básico` abre `UpsellModal` antes da decisão final.
  - `Plano Completo` aponta direto para `CHECKOUT_LINKS.complete`.
  - `ExitOfferModal` arma 1x por sessão no back-redirect mobile (`popstate`) e exit intent desktop (`mouseleave clientY <= 0`), bloqueado enquanto `UpsellModal` estiver aberto.
  - `ScrollOfferNudge` aparece após `#demo-carousel`, oculta quando `#planos` está visível e reaparece abaixo da oferta.
  - `bonusesIncludedByPlan.basic === false` e `complete === true`.
- **Links de Checkout Limpos:** Nunca incluir `utm_` dentro de `CHECKOUT_LINKS` (deixar sempre para o script de tracking `rrbfyutm`).

## 3. Regras do Entregável (Web App + PDF)

- **Contraste Fixo de Comparação:** `ORIGINAL / OK` em verde `#10B981` vs `ALERTA / DEFEITO` em vermelho `#EF4444`.
- **Textos Exatos do CSV:** As setas e chamadas visuais das fichas no Web App, no PDF e nas 10 imagens do carrossel devem preservar exatamente os textos das colunas de destaque do CSV.
- **Persistência Offline no Celular:** O checklist interativo e a calculadora devem salvar o estado em `localStorage` com chave isolada por produto.
