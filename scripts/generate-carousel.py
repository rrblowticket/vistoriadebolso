#!/usr/bin/env python3
"""Gera 10 imagens .webp (900x1200, 3:4, RGB, < 122.880 bytes, quality >= 75) a partir do PDF real do manual."""

import base64
import html
import io
import json
import os
import shutil
from pathlib import Path

import pymupdf
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT_DIR = Path(__file__).resolve().parent.parent
CONFIG_DIR = ROOT_DIR / "config"
CAROUSEL_OUT_DIR = ROOT_DIR / "carrossel_pagina"
SALES_CAROUSEL_DIR = ROOT_DIR / "pagina-vendas" / "public" / "images" / "carousel"
MAX_BYTES = 122880  # 120 * 1024

CHROME_PATH = "/usr/bin/google-chrome"


def load_json(name: str) -> dict:
    return json.loads((CONFIG_DIR / name).read_text("utf-8"))


def save_webp_900x1200(png_bytes: bytes, dst_path: Path, min_quality: int = 75) -> tuple[int, int, int, int]:
    dst_path.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(io.BytesIO(png_bytes)) as raw:
        img = raw.convert("RGB")
        assert img.width == 900 and img.height == 1200, f"Dimensão inválida {img.size} para {dst_path.name}"
        for quality in (88, 84, 80, 78, 76, 75):
            if quality < min_quality:
                continue
            img.save(dst_path, format="WEBP", quality=quality, method=6)
            size = dst_path.stat().st_size
            if size < MAX_BYTES:
                return img.width, img.height, size, quality

    final_size = dst_path.stat().st_size
    raise RuntimeError(
        f"Card {dst_path.name} excedeu {MAX_BYTES} bytes com quality >= {min_quality} (ficou {final_size} bytes)."
    )


def extract_page_photo_uris(doc: pymupdf.Document, card: dict) -> list[str]:
    """Extrai as fotos reais da página 1-based do PDF em resolução nítida (sem cortar)."""
    pdf_page = int(card["pdfPage"])
    page = doc[pdf_page - 1]

    # Confirma que a página contém parte significativa do título para evitar desalinhamento silencioso
    page_text = " ".join(page.get_text("text").split()).lower()
    title_words = [w.strip(",.:;!?").lower() for w in card["title"].split() if len(w.strip(",.:;!?")) >= 4]
    matched = sum(1 for w in title_words if w in page_text)
    if title_words and matched < max(1, len(title_words) // 2):
        raise RuntimeError(
            f"Página {pdf_page} do PDF não parece corresponder ao título '{card['title']}'."
        )

    raw_rects: list[pymupdf.Rect] = []
    if card.get("cropBox"):
        x0, y0, x1, y1 = card["cropBox"]
        pr = page.rect
        raw_rects.append(pymupdf.Rect(pr.width * x0, pr.height * y0, pr.width * x1, pr.height * y1))
    else:
        seen = set()
        for info in page.get_images(full=True):
            xref = info[0]
            for r in page.get_image_rects(xref):
                key = (round(r.x0, 1), round(r.y0, 1), round(r.x1, 1), round(r.y1, 1))
                if key not in seen and r.width > 40 and r.height > 40:
                    seen.add(key)
                    raw_rects.append(r)
        # Ordena por linha (bucket de ~60pt) e depois coluna da esquerda para direita
        raw_rects.sort(key=lambda r: (round(r.y0 / 60.0), r.x0))

    if not raw_rects:
        raise RuntimeError(f"Nenhuma imagem encontrada na página {pdf_page} ({card['title']}).")

    uris: list[str] = []
    for r in raw_rects:
        # Margem mínima de 1pt e renderização nítida a 240 DPI
        pix = page.get_pixmap(clip=r, dpi=240, alpha=False)
        png_bytes = pix.tobytes("png")
        b64 = base64.b64encode(png_bytes).decode("ascii")
        uris.append(f"data:image/png;base64,{b64}")
    return uris


def render_card_html(card: dict, photo_uris: list[str], theme: dict, brand_tag: str) -> str:
    c = theme["colors"]
    primary = c.get("primary", "#146348")
    dark = c.get("primaryDark", "#152126")
    accent = c.get("accent", "#F4B544")
    bg_soft = c.get("background", "#F6F7F3")
    mint_bg = c.get("mintBg", "#E6EEE6")
    mint_border = c.get("mintBorder", "#A9C2B1")
    danger = c.get("danger", "#B42318")

    # Ajusta grade conforme quantidade de fotos reais extraídas da página (2 lado a lado ou 4 em 2x2)
    is_four = len(photo_uris) >= 4
    grid_cols = "1fr 1fr" if len(photo_uris) >= 2 else "1fr"
    box_height = "150px" if is_four else "228px"

    photos_html = "".join(
        f'<div class="photo-slot" style="height:{box_height};"><img src="{uri}" alt="" /></div>'
        for uri in photo_uris[:4]
    )

    # Adapta escala de tipografia caso os textos de um card sejam mais longos para caber em 900x1200 sem corte
    total_chars = sum(len(card[k]) for k in ("orientacao", "observacao", "registro", "atencao"))
    body_px = 21 if total_chars > 420 else 22.5
    title_px = 38 if len(card["title"]) > 34 else 42

    badge_text = card["badge"]
    if "/" not in badge_text and "Verificação" in badge_text:
        badge_text = f"{badge_text} / 28"

    return f"""<!doctype html>
<html lang="pt-BR">
<head>
  <meta charset="utf-8" />
  <style>
    * {{ box-sizing: border-box; margin: 0; padding: 0; }}
    html, body {{
      width: 900px;
      height: 1200px;
      font-family: Inter, system-ui, -apple-system, sans-serif;
      background: #ffffff;
      color: {dark};
      overflow: hidden;
    }}
    body {{
      display: flex;
      flex-direction: column;
      border: 3px solid {mint_border};
    }}
    .topbar {{
      background: {primary};
      color: #ffffff;
      padding: 20px 36px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-shrink: 0;
    }}
    .sec-name {{
      font-size: 20px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #ffffff;
    }}
    .badge-pill {{
      background: {accent};
      color: {dark};
      padding: 7px 18px;
      border-radius: 999px;
      font-size: 18px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.03em;
      white-space: nowrap;
    }}
    .main {{
      flex: 1;
      padding: 24px 36px 18px;
      display: flex;
      flex-direction: column;
      gap: 16px;
      background: #ffffff;
    }}
    .title {{
      font-size: {title_px}px;
      font-weight: 900;
      line-height: 1.08;
      letter-spacing: -0.02em;
      color: {dark};
    }}
    .photo-grid {{
      display: grid;
      grid-template-columns: {grid_cols};
      gap: 12px;
      background: {bg_soft};
      border: 2px solid {mint_border};
      border-radius: 16px;
      padding: 12px;
      flex-shrink: 0;
    }}
    .photo-slot {{
      width: 100%;
      background: #ffffff;
      border-radius: 10px;
      border: 1.5px solid #e2e8f0;
      overflow: hidden;
      display: flex;
      align-items: center;
      justify-content: center;
    }}
    .photo-slot img {{
      width: 100%;
      height: 100%;
      object-fit: contain;
      display: block;
    }}
    .blocks {{
      display: flex;
      flex-direction: column;
      gap: 11px;
      flex: 1;
    }}
    .blk {{
      background: {bg_soft};
      border: 1.5px solid #d5e0d8;
      border-left: 7px solid {primary};
      border-radius: 12px;
      padding: 11px 16px;
    }}
    .blk-reg {{
      background: {mint_bg};
      border-color: {mint_border};
      border-left-color: {primary};
    }}
    .blk-att {{
      background: #fffbeb;
      border-color: #f3d285;
      border-left-color: {danger};
    }}
    .blk-lbl {{
      display: inline-block;
      font-size: 14px;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: {primary};
      margin-bottom: 3px;
    }}
    .blk-att .blk-lbl {{
      color: {danger};
    }}
    .blk-txt {{
      font-size: {body_px}px;
      font-weight: 600;
      line-height: 1.28;
      color: {dark};
    }}
    .footer {{
      background: {dark};
      color: #ffffff;
      padding: 15px 36px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-shrink: 0;
    }}
    .foot-note {{
      font-size: 17px;
      font-weight: 700;
      color: #f6f7f3;
    }}
    .foot-brand {{
      background: {primary};
      color: #ffffff;
      border: 1.5px solid rgba(255,255,255,0.25);
      border-radius: 8px;
      padding: 6px 14px;
      font-size: 16px;
      font-weight: 900;
    }}
  </style>
</head>
<body>
  <header class="topbar">
    <span class="sec-name">{html.escape(card["section"])}</span>
    <span class="badge-pill">{html.escape(badge_text)}</span>
  </header>

  <main class="main">
    <h1 class="title">{html.escape(card["title"])}</h1>

    <div class="photo-grid">
      {photos_html}
    </div>

    <div class="blocks">
      <div class="blk">
        <div class="blk-lbl">Orientação</div>
        <div class="blk-txt">{html.escape(card["orientacao"])}</div>
      </div>

      <div class="blk">
        <div class="blk-lbl">Observação</div>
        <div class="blk-txt">{html.escape(card["observacao"])}</div>
      </div>

      <div class="blk blk-reg">
        <div class="blk-lbl">Registro</div>
        <div class="blk-txt">{html.escape(card["registro"])}</div>
      </div>

      <div class="blk blk-att">
        <div class="blk-lbl">Atenção</div>
        <div class="blk-txt">{html.escape(card["atencao"])}</div>
      </div>
    </div>
  </main>

  <footer class="footer">
    <span class="foot-note">Exemplo do guia • 33 páginas • 28 verificações</span>
    <span class="foot-brand">Vistoria de Bolso</span>
  </footer>
</body>
</html>"""


def main():
    theme = load_json("theme.json")
    manifest = load_json("carousel-cards.json")

    pdf_path = ROOT_DIR / manifest["pdfPath"]
    if not pdf_path.exists():
        raise FileNotFoundError(f"PDF fonte não encontrado: {pdf_path}")

    CAROUSEL_OUT_DIR.mkdir(parents=True, exist_ok=True)
    SALES_CAROUSEL_DIR.mkdir(parents=True, exist_ok=True)

    doc = pymupdf.open(str(pdf_path))
    cards = manifest["cards"]
    assert len(cards) == 10, f"Esperado 10 cards no manifesto, encontrados {len(cards)}"

    kwargs = {"headless": True, "args": ["--no-sandbox", "--disable-dev-shm-usage"]}
    if os.path.exists(CHROME_PATH):
        kwargs["executable_path"] = CHROME_PATH

    print("=== INVENTÁRIO DOS 10 CARDS DO CARROSSEL (900x1200 RGB < 122.880 bytes, quality >= 75) ===")
    with sync_playwright() as p:
        browser = p.chromium.launch(**kwargs)
        try:
            page = browser.new_page(viewport={"width": 900, "height": 1200}, device_scale_factor=1)
            for card in cards:
                slot = int(card["slot"])
                photo_uris = extract_page_photo_uris(doc, card)
                card_html = render_card_html(card, photo_uris, theme, manifest["brandTag"])
                page.set_content(card_html, wait_until="load")

                metrics = page.evaluate("""() => {
                    const imgs = Array.from(document.images);
                    const broken = imgs.filter(i => !i.complete || i.naturalWidth === 0).length;
                    const blocks = document.querySelector('.blocks');
                    const main = document.querySelector('.main');
                    const footer = document.querySelector('.footer');
                    return {
                        broken,
                        scrollH: document.documentElement.scrollHeight,
                        scrollW: document.documentElement.scrollWidth,
                        blocksOverflow: blocks ? blocks.scrollHeight > blocks.clientHeight + 2 : false,
                        footerBottom: footer ? footer.getBoundingClientRect().bottom : 0,
                        mainBottom: main ? main.getBoundingClientRect().bottom : 0,
                    };
                }""")
                if metrics["broken"]:
                    raise RuntimeError(f"Imagem quebrada ao renderizar slot {slot}")
                if metrics["scrollW"] > 900 or metrics["scrollH"] > 1200 or metrics["blocksOverflow"]:
                    raise RuntimeError(f"Overflow visual detectado no slot {slot}: {metrics}")

                png_bytes = page.screenshot()
                out_name = f"ficha-{slot:02d}.webp"
                out_carousel = CAROUSEL_OUT_DIR / out_name
                w, h, sz, q = save_webp_900x1200(png_bytes, out_carousel, min_quality=75)
                shutil.copy2(out_carousel, SALES_CAROUSEL_DIR / out_name)
                print(
                    f"OK  {out_name} (p.{card['pdfPage']:02d}, {len(photo_uris)} fotos) | "
                    f"{w}x{h} RGB q={q} -> {sz} bytes ({sz / 1024:.1f} KB)"
                )
        finally:
            browser.close()


if __name__ == "__main__":
    main()
