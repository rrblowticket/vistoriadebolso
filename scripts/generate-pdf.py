#!/usr/bin/env python3
"""Renderiza entregavel_final.pdf otimizado para leitura no celular via Chromium headless."""

import base64
import html
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

ROOT_DIR = Path(__file__).resolve().parent.parent
CONFIG_DIR = ROOT_DIR / "config"
WEBAPP_PUBLIC = ROOT_DIR / "webapp" / "public"
PDF_OUT = ROOT_DIR / "entregavel_final.pdf"

CHROME_PATH = "/usr/bin/google-chrome"


def load_json(name: str) -> dict:
    return json.loads((CONFIG_DIR / name).read_text("utf-8"))


def to_data_uri(image_rel_path: str) -> str:
    clean = image_rel_path.lstrip("/")
    file_path = WEBAPP_PUBLIC / clean
    if not file_path.exists():
        raise FileNotFoundError(f"Imagem não encontrada para PDF: {file_path}")
    ext = file_path.suffix.lower().lstrip(".")
    mime = "image/webp" if ext == "webp" else f"image/{'jpeg' if ext in ('jpg', 'jpeg') else ext}"
    b64 = base64.b64encode(file_path.read_bytes()).decode("ascii")
    return f"data:{mime};base64,{b64}"


def build_pdf_html(theme: dict, deliverable: dict) -> str:
    c = theme["colors"]
    primary = c.get("primary", "#005B96")
    primary_dark = c.get("primaryDark", "#003F6B")
    accent = c.get("accent", "#FFAA00")
    ok_c = c.get("statusOk", "#10B981")
    err_c = c.get("statusDefect", "#EF4444")

    modules_by_id = {m["id"]: m["name"] for m in deliverable["modules"]}
    cards = deliverable["cards"]
    bonuses = deliverable.get("bonuses", [])

    module_pills_html = "".join(
        f'<div class="mod-row"><strong>{html.escape(m["name"])}</strong><span>{html.escape(m["description"])}</span></div>'
        for m in deliverable["modules"]
    )

    quick_steps_html = "".join(
        f'<div class="step-card"><span class="step-num">{i+1}</span><p>{html.escape(step)}</p></div>'
        for i, step in enumerate(deliverable.get("quickStartSteps", []))
    )

    card_pages = []
    def fmt_pt(val: int) -> str:
        return f"{val:,}".replace(",", ".")

    for card in cards:
        ok_uri = to_data_uri(card["imageOk"])
        def_uri = to_data_uri(card["imageDefect"])
        mod_name = modules_by_id.get(card["moduleId"], card["moduleId"])
        card_pages.append(f"""
        <section class="page card-page">
          <div class="card-header">
            <span class="mod-badge">{html.escape(mod_name)}</span>
            <span class="num-badge">FICHA #{html.escape(str(card['id']))}</span>
          </div>
          <div class="card-body">
            <div class="meta-row">
              <span class="sev-badge">Gravidade: {html.escape(card['severity'])}</span>
              <span class="disc-badge">Abatimento est.: {html.escape(deliverable['currencySymbol'])} {fmt_pt(card['estimatedDiscountMin'])} – {fmt_pt(card['estimatedDiscountMax'])}</span>
            </div>
            <h2 class="card-title">{html.escape(card['title'])}</h2>

            <div class="cmp cmp-ok">
              <div class="cmp-pill" style="background:{ok_c};">✓ ORIGINAL / OK</div>
              <div class="cmp-img"><img src="{ok_uri}" alt="Original OK" /></div>
              <div class="cmp-arrow" style="border-left:4px solid {ok_c};">
                <span class="dot" style="background:{ok_c};">➜</span>
                <span>{html.escape(card['arrowTextOk'])}</span>
              </div>
            </div>

            <div class="cmp cmp-def">
              <div class="cmp-pill" style="background:{err_c};">⚠ ALERTA DE DEFEITO</div>
              <div class="cmp-img"><img src="{def_uri}" alt="Alerta Defeito" /></div>
              <div class="cmp-arrow" style="border-left:4px solid {err_c};">
                <span class="dot" style="background:{err_c};">➜</span>
                <span>{html.escape(card['arrowTextDefect'])}</span>
              </div>
            </div>

            <div class="test-box">
              <strong>⏱ Teste Prático de 30 Segundos:</strong>
              <span>{html.escape(card['quickTest30s'])}</span>
            </div>
          </div>
        </section>
        """)

    checklist_rows = "".join(
        f"""<tr>
          <td class="td-id">#{html.escape(str(card['id']))}</td>
          <td><strong>{html.escape(card['title'])}</strong><br/><small>{html.escape(modules_by_id.get(card['moduleId'], ''))}</small></td>
          <td class="td-box">[ &nbsp; ] OK &nbsp; [ &nbsp; ] DEF</td>
          <td class="td-disc">{html.escape(deliverable['currencySymbol'])} {fmt_pt(card['estimatedDiscountMin'])}–{fmt_pt(card['estimatedDiscountMax'])}</td>
        </tr>"""
        for card in cards
    )

    bonus_blocks = []
    for b in bonuses:
        items_html = ""
        if b.get("content"):
            items_html = "<ul>" + "".join(f"<li>{html.escape(line)}</li>" for line in b["content"]) + "</ul>"
        elif b.get("editableTemplate"):
            items_html = f'<pre class="tpl-pre">{html.escape(b["editableTemplate"])}</pre>'
        bonus_blocks.append(f"""
        <div class="bonus-card">
          <div class="bonus-head">
            <span class="bonus-pill">{html.escape(b['badge'])}</span>
            <h3>{html.escape(b['title'])}</h3>
          </div>
          <p class="bonus-sum">{html.escape(b['summary'])}</p>
          {items_html}
        </div>
        """)

    return f"""<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <style>
    @page {{
      size: 148mm 260mm;
      margin: 0;
    }}
    * {{ box-sizing: border-box; margin: 0; padding: 0; }}
    body {{
      font-family: Inter, system-ui, -apple-system, sans-serif;
      color: #0f172a;
      background: #ffffff;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }}
    .page {{
      width: 148mm;
      height: 260mm;
      page-break-after: always;
      overflow: hidden;
      display: flex;
      flex-direction: column;
      background: #ffffff;
    }}
    .page:last-child {{ page-break-after: auto; }}
    /* COVER */
    .cover {{
      background: linear-gradient(160deg, {primary} 0%, {primary_dark} 100%);
      color: #ffffff;
      padding: 16mm 12mm;
      justify-content: space-between;
    }}
    .cover-tag {{
      display: inline-block;
      background: {accent};
      color: #111111;
      font-weight: 900;
      font-size: 9.5pt;
      padding: 6px 14px;
      border-radius: 999px;
      width: fit-content;
    }}
    .cover h1 {{
      font-size: 26pt;
      font-weight: 900;
      line-height: 1.08;
      margin-top: 10mm;
      letter-spacing: -0.02em;
    }}
    .cover .sub {{
      font-size: 11.5pt;
      line-height: 1.45;
      opacity: 0.92;
      margin-top: 5mm;
    }}
    .mod-list {{
      display: flex;
      flex-direction: column;
      gap: 3.5mm;
      margin-top: 8mm;
    }}
    .mod-row {{
      background: rgba(255,255,255,0.12);
      border: 1px solid rgba(255,255,255,0.22);
      border-radius: 10px;
      padding: 3.2mm 4mm;
      display: flex;
      flex-direction: column;
      gap: 1mm;
    }}
    .mod-row strong {{ font-size: 10pt; color: #ffe08a; }}
    .mod-row span {{ font-size: 8.5pt; opacity: 0.9; }}
    .cover-foot {{
      border-top: 1px solid rgba(255,255,255,0.25);
      padding-top: 4mm;
      display: flex;
      justify-content: space-between;
      font-size: 8.5pt;
      font-weight: 700;
      opacity: 0.9;
    }}
    /* QUICK START */
    .inner-page {{
      padding: 12mm 10mm;
      gap: 5mm;
    }}
    .sec-kicker {{
      font-size: 8.5pt;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: {primary};
    }}
    .sec-h2 {{
      font-size: 18pt;
      font-weight: 900;
      line-height: 1.15;
      color: #0f172a;
    }}
    .step-card {{
      display: flex;
      gap: 4mm;
      align-items: center;
      background: #f8fafc;
      border: 1.5px solid #e2e8f0;
      border-radius: 12px;
      padding: 4mm;
    }}
    .step-num {{
      width: 9mm;
      height: 9mm;
      border-radius: 999px;
      background: {primary};
      color: #ffffff;
      font-weight: 900;
      font-size: 11pt;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }}
    .step-card p {{ font-size: 9.5pt; line-height: 1.4; font-weight: 600; }}
    .legend-grid {{
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 4mm;
      margin-top: 2mm;
    }}
    .leg {{
      border-radius: 12px;
      padding: 4mm;
      font-size: 8.8pt;
      line-height: 1.4;
    }}
    /* CARD PAGE */
    .card-header {{
      background: {primary};
      color: #ffffff;
      padding: 4mm 6mm;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }}
    .mod-badge {{ font-size: 9pt; font-weight: 800; color: #ffe08a; text-transform: uppercase; }}
    .num-badge {{ background: rgba(255,255,255,0.18); padding: 2px 10px; border-radius: 999px; font-weight: 900; font-size: 9pt; }}
    .card-body {{
      flex: 1;
      padding: 4.5mm 6mm;
      display: flex;
      flex-direction: column;
      gap: 3mm;
    }}
    .meta-row {{ display: flex; justify-content: space-between; gap: 3mm; }}
    .sev-badge, .disc-badge {{
      font-size: 7.8pt;
      font-weight: 800;
      padding: 2px 8px;
      border-radius: 6px;
      background: #f1f5f9;
      color: #334155;
    }}
    .disc-badge {{ background: #fef3c7; color: #78350f; }}
    .card-title {{ font-size: 13.5pt; font-weight: 900; line-height: 1.15; color: #0f172a; }}
    .cmp {{
      border-radius: 12px;
      padding: 3mm;
      display: flex;
      flex-direction: column;
      gap: 2.2mm;
    }}
    .cmp-ok {{ background: #ecfdf5; border: 2px solid {ok_c}; }}
    .cmp-def {{ background: #fef2f2; border: 2px solid {err_c}; }}
    .cmp-pill {{
      color: #ffffff;
      font-size: 8pt;
      font-weight: 900;
      padding: 2px 10px;
      border-radius: 999px;
      width: fit-content;
    }}
    .cmp-img {{
      height: 56mm;
      width: 100%;
      background: #f8fafc;
      border-radius: 8px;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
    }}
    .cmp-ok .cmp-img {{ background: #ecfdf5; }}
    .cmp-def .cmp-img {{ background: #fef2f2; }}
    .cmp-img img {{ width: 100%; height: 100%; object-fit: contain; display: block; }}
    .cmp-arrow {{
      background: #ffffff;
      border-radius: 8px;
      padding: 2.2mm 3mm;
      display: flex;
      align-items: center;
      gap: 2.5mm;
      font-size: 8.5pt;
      font-weight: 700;
      line-height: 1.3;
    }}
    .dot {{
      width: 5.5mm;
      height: 5.5mm;
      border-radius: 999px;
      color: #ffffff;
      font-size: 8.5pt;
      font-weight: 900;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }}
    .test-box {{
      margin-top: auto;
      background: #0f172a;
      color: #ffffff;
      border-radius: 10px;
      padding: 3.2mm 4mm;
      font-size: 8.4pt;
      line-height: 1.35;
    }}
    .test-box strong {{ color: {accent}; display: block; margin-bottom: 1mm; }}
    /* TABLE */
    table {{ width: 100%; border-collapse: collapse; margin-top: 3mm; font-size: 8pt; }}
    th {{ background: {primary}; color: #ffffff; text-align: left; padding: 2.5mm; font-weight: 800; }}
    td {{ border-bottom: 1px solid #e2e8f0; padding: 2.4mm; vertical-align: middle; }}
    .td-id {{ font-weight: 900; color: {primary}; width: 10mm; }}
    .td-box {{ font-weight: 800; width: 28mm; white-space: nowrap; }}
    .td-disc {{ font-weight: 800; color: #b45309; width: 24mm; white-space: nowrap; }}
    /* BONUSES */
    .bonus-card {{
      background: #f8fafc;
      border: 1.5px solid #cbd5e1;
      border-radius: 12px;
      padding: 4mm;
      display: flex;
      flex-direction: column;
      gap: 2mm;
    }}
    .bonus-head {{ display: flex; align-items: center; gap: 3mm; }}
    .bonus-pill {{ background: {primary}; color: #ffe08a; font-size: 8pt; font-weight: 900; padding: 2px 8px; border-radius: 999px; }}
    .bonus-head h3 {{ font-size: 10.5pt; font-weight: 900; }}
    .bonus-sum {{ font-size: 8.5pt; color: #475569; font-weight: 600; }}
    .bonus-card ul {{ padding-left: 4.5mm; font-size: 8.2pt; line-height: 1.4; color: #1e293b; }}
    .tpl-pre {{
      background: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 3mm;
      font-family: monospace;
      font-size: 7pt;
      line-height: 1.35;
      white-space: pre-wrap;
    }}
  </style>
</head>
<body>
  <section class="page cover">
    <div>
      <span class="cover-tag">{html.escape(deliverable.get('coverTag', 'GUIA DIGITAL DE BOLSO'))}</span>
      <h1>{html.escape(deliverable['productTitle'])}</h1>
      <p class="sub">{html.escape(deliverable['productSubtitle'])}</p>
      <div class="mod-list">{module_pills_html}</div>
    </div>
    <div class="cover-foot">
      <span>{len(cards)} FICHAS VISUAIS</span>
      <span>VERSÃO MOBILE-FIRST</span>
    </div>
  </section>

  <section class="page inner-page">
    <span class="sec-kicker">Guia Rápido</span>
    <h2 class="sec-h2">Como aplicar sua inspeção em 15 minutos</h2>
    {quick_steps_html}
    <div class="legend-grid">
      <div class="leg" style="background:#ecfdf5;border:2px solid {ok_c};">
        <strong style="color:#065f46;">✓ VERDE = PADRÃO ORIGINAL</strong><br/>
        Aspecto íntegro, sem sinais de intervenção ou desgaste incompatível.
      </div>
      <div class="leg" style="background:#fef2f2;border:2px solid {err_c};">
        <strong style="color:#991b1b;">⚠ VERMELHO = ALERTA / DEFEITO</strong><br/>
        Indício de reparo, maquiagem ou desgaste para usar na negociação.
      </div>
    </div>
  </section>

  {''.join(card_pages)}

  <section class="page inner-page">
    <span class="sec-kicker">Resumo Prático</span>
    <h2 class="sec-h2">Checklist &amp; Tabela de Negociação</h2>
    <table>
      <thead><tr><th>ID</th><th>Item Verificado</th><th>Status</th><th>Abatimento</th></tr></thead>
      <tbody>{checklist_rows}</tbody>
    </table>
  </section>

  <section class="page inner-page">
    <span class="sec-kicker">Bônus Exclusivos (Parte 1)</span>
    <h2 class="sec-h2">Guias &amp; Dossiês Complementares</h2>
    {''.join(bonus_blocks[:3])}
  </section>

  <section class="page inner-page">
    <span class="sec-kicker">Bônus Exclusivos (Parte 2)</span>
    <h2 class="sec-h2">Protocolos &amp; Modelo Editável</h2>
    {''.join(bonus_blocks[3:])}
  </section>
</body>
</html>"""


def main():
    theme = load_json("theme.json")
    deliverable = load_json("deliverable.json")
    html_content = build_pdf_html(theme, deliverable)

    kwargs = {"headless": True, "args": ["--no-sandbox", "--disable-dev-shm-usage"]}
    if os.path.exists(CHROME_PATH):
        kwargs["executable_path"] = CHROME_PATH

    with sync_playwright() as p:
        browser = p.chromium.launch(**kwargs)
        try:
            page = browser.new_page()
            page.set_content(html_content, wait_until="load")
            broken = page.evaluate(
                "Array.from(document.images).filter(i => !i.complete || i.naturalWidth === 0).length"
            )
            if broken:
                raise RuntimeError(f"Encontradas {broken} imagens quebradas no PDF!")
            img_count = page.evaluate("document.images.length")
            page.pdf(
                path=str(PDF_OUT),
                width="148mm",
                height="260mm",
                print_background=True,
                margin={"top": "0mm", "right": "0mm", "bottom": "0mm", "left": "0mm"},
            )
            size_kb = PDF_OUT.stat().st_size / 1024
            print(f"OK {PDF_OUT.name} gerado com {img_count} imagens válidas -> {size_kb:.1f} KB")
        finally:
            browser.close()


if __name__ == "__main__":
    main()
