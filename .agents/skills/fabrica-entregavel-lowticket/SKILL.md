---
name: fabrica-entregavel-lowticket
description: Transforma uma Concepção ACO e um .zip de imagens/CSV em dois entregáveis prontos (Web App Mobile-First + PDF Digital) mais 10 imagens 3:4 para o carrossel da página de vendas, usando a base do repositório rrblowticket/template-lowticket.
---

# SKILL: FÁBRICA DE ENTREGÁVEL LOW-TICKET (WEB APP + PDF)

## Objetivo
Transformar uma Concepção ACO e um `.zip` de imagens/CSV em dois entregáveis prontos:
1. Um Web App Mobile-First (`/webapp/`) leve, interativo e hospedável na Vercel.
2. Um PDF Digital paginado (`entregavel_final.pdf`) otimizado para leitura no celular.

## Base Recomendada (Template Reutilizável)
Utilize o repositório `rrblowticket/template-lowticket` (pasta `webapp/`, `config/theme.json`, `config/deliverable.json` e `scripts/`).

## Regras de Execução
1. Descompacte o `.zip` de ativos e leia todos os arquivos `.csv` e notas de triagem (`TRIAGEM_TROCA.md`, `observacoes_qualidade.md` ou equivalentes) antes de montar o layout — preferencialmente rodando `node scripts/import-csv.mjs <arquivo.zip>` para validar pares, converter para `.webp` (< 120KB) e popular `config/deliverable.json`.
2. Crie ou ajuste uma identidade visual coerente em `config/theme.json` com a Concepção ACO fornecida (paleta contrastante, tipografia forte para títulos e leitura limpa para mobile).
3. Para produtos comparativos ou de fichas técnicas:
   - Exiba comparação clara (`ORIGINAL/OK` em verde `#10B981` vs `ALERTA/DEFEITO` em vermelho `#EF4444`).
   - Adicione setas/overlays visuais com os textos exatos da coluna de destaque do CSV (`arrowTextOk` / `arrowTextDefect`).
   - Inclua navegação por módulos (`ModuleNav`), barra de progresso, checklist interativo salvo em `localStorage` (`InteractiveChecklist`) e calculadora prática relacionada ao tema (`SavingsCalculator`).
4. Gere também 10 imagens `.webp` (proporção 3:4, `< 120KB`) das 10 melhores fichas diagramadas e salve na pasta `/carrossel_pagina/` (e `pagina-vendas/public/images/carousel/`) rodando `npm run generate:carousel` (`scripts/generate-carousel.py`).
5. Renderize o PDF final em alta nitidez via script (`npm run generate:pdf` usando `scripts/generate-pdf.py` com Playwright/Chromium) e valide visualmente que não há imagens quebradas (`naturalWidth > 0`) e que todas as páginas cabem limpas na tela do celular.
6. Finalize com `npm run build:webapp` e confira no navegador desktop e mobile antes de publicar na Vercel.
