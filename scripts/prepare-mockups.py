#!/usr/bin/env python3
"""Prepara os 6 mockups transparentes (.webp RGBA < 122.880 bytes) da pasta sources/mockups/."""

import argparse
import importlib.util
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage

ROOT_DIR = Path(__file__).resolve().parent.parent
SOURCES_DIR = ROOT_DIR / "sources" / "mockups"
OUT_IMAGES_DIR = ROOT_DIR / "pagina-vendas" / "public" / "images"
MAX_BYTES = 122880  # 120 * 1024

# Carrega helper de optimize-images.py
_opt_spec = importlib.util.spec_from_file_location("optimize_images", ROOT_DIR / "scripts" / "optimize-images.py")
_opt_mod = importlib.util.module_from_spec(_opt_spec)
_opt_spec.loader.exec_module(_opt_mod)
save_webp_respecting_quality = _opt_mod.save_webp_respecting_quality


def _crop_tight_rgba(img: Image.Image, alpha_threshold: int = 12) -> Image.Image:
    arr = np.array(img.convert("RGBA"))
    alpha = arr[:, :, 3]
    ys, xs = np.where(alpha > alpha_threshold)
    if len(xs) == 0 or len(ys) == 0:
        raise RuntimeError("Imagem resultou totalmente transparente após recorte.")
    x0, x1 = int(xs.min()), int(xs.max()) + 1
    y0, y1 = int(ys.min()), int(ys.max()) + 1
    return Image.fromarray(arr[y0:y1, x0:x1], mode="RGBA")


def fit_on_square_rgba(img: Image.Image, target_size: int, pad_ratio: float = 0.03) -> Image.Image:
    """Recorta o bounding box útil e centraliza proporcionalmente no canvas RGBA quadrado."""
    cropped = _crop_tight_rgba(img)

    usable = max(1, round(target_size * (1.0 - 2.0 * pad_ratio)))
    scale = min(usable / cropped.width, usable / cropped.height)
    new_w = max(1, round(cropped.width * scale))
    new_h = max(1, round(cropped.height * scale))
    resized = cropped.resize((new_w, new_h), Image.Resampling.LANCZOS)

    canvas = Image.new("RGBA", (target_size, target_size), (0, 0, 0, 0))
    ox = (target_size - new_w) // 2
    oy = (target_size - new_h) // 2
    canvas.paste(resized, (ox, oy), resized)
    return canvas


def _c_connected_bg_removal(
    bg_candidate: np.ndarray,
    extra_seed_points: list[tuple[int, int]] | None = None,
    min_fg_component: int = 1200,
) -> np.ndarray:
    """Identifica em C todos componentes de fundo conectados à borda ou a vãos externos conhecidos."""
    h, w = bg_candidate.shape
    lbl, _ = ndimage.label(bg_candidate)
    bg_labels = (
        set(np.unique(lbl[0, :]))
        | set(np.unique(lbl[-1, :]))
        | set(np.unique(lbl[:, 0]))
        | set(np.unique(lbl[:, -1]))
    )
    if extra_seed_points:
        for sx, sy in extra_seed_points:
            if 0 <= sy < h and 0 <= sx < w and lbl[sy, sx] > 0:
                bg_labels.add(int(lbl[sy, sx]))
    bg_labels.discard(0)

    is_bg = np.isin(lbl, list(bg_labels))
    fg = ~is_bg
    fg = ndimage.binary_fill_holes(fg)

    # Remove eventuais micro-fragmentos isolados no exterior
    fg_lbl, n_fg = ndimage.label(fg)
    if n_fg > 1:
        sizes = ndimage.sum(fg, fg_lbl, range(1, n_fg + 1))
        keep = [idx + 1 for idx, sz in enumerate(sizes) if sz >= min_fg_component]
        fg = np.isin(fg_lbl, keep)
    return fg


def _apply_clean_alpha_and_decontaminate(
    rgb: np.ndarray, fg: np.ndarray, halo_mode: str = "bright"
) -> Image.Image:
    # Suavização subpixel de 1px na borda + descontaminação de halo externo (claro ou escuro)
    dist_out = ndimage.distance_transform_edt(~fg)
    dist_in = ndimage.distance_transform_edt(fg)

    alpha = np.where(fg, 255.0, 0.0)
    outer_aa = (dist_out > 0) & (dist_out <= 1.2)
    alpha = np.where(outer_aa, np.clip((1.2 - dist_out) / 1.2 * 165.0, 0, 165), alpha)

    eroded = ndimage.binary_erosion(fg, iterations=3)
    rgb_out = rgb.copy()
    if np.any(eroded):
        _, nearest_idx = ndimage.distance_transform_edt(~eroded, return_indices=True)
        inner_rgb = rgb[nearest_idx[0], nearest_idx[1]]
        border_band = ((dist_in > 0) & (dist_in <= 1.6)) | outer_aa
        if halo_mode == "dark":
            contaminated = np.sum(inner_rgb - rgb, axis=2) > 35.0
        else:
            contaminated = np.sum(rgb - inner_rgb, axis=2) > 40.0
        fix = border_band & contaminated
        rgb_out[fix] = 0.25 * rgb[fix] + 0.75 * inner_rgb[fix]

    out = np.dstack([np.clip(rgb_out, 0, 255), np.clip(alpha, 0, 255)]).astype(np.uint8)
    return Image.fromarray(out, mode="RGBA")


def extract_hero_mockup(src_path: Path) -> Image.Image:
    """Remove fundo externo + painel cinza arredondado + vãos inferiores do Hero preservando creme/branco interno."""
    arr = np.array(Image.open(src_path).convert("RGB"), dtype=np.float32)
    h, w, _ = arr.shape
    chroma = arr.max(axis=2) - arr.min(axis=2)
    warmth = arr[:, :, 0] - arr[:, :, 2]
    luma = arr.mean(axis=2)

    gx = np.abs(np.diff(luma, axis=1, prepend=luma[:, :1]))
    gy = np.abs(np.diff(luma, axis=0, prepend=luma[:1, :]))
    grad = np.maximum(gx, gy)

    # Fundo externo e painel traseiro + sombras projetadas nos cantos inferiores são neutros (warmth <= 3).
    y_grid = np.broadcast_to(np.arange(h)[:, None], (h, w))
    bottom_zone = y_grid >= round(h * 0.78)
    neutral_bg = (warmth <= 3.0) & (chroma <= 10.0) & (grad <= 16.0) & (
        (luma >= 150.0) | (bottom_zone & (luma >= 130.0))
    )

    # Sementes nos dois vãos cinza entre o livro central e as fichas laterais inferiores + base esquerda/direita
    seeds = [
        (310, 1105),
        (910, 1105),
        (300, 1140),
        (920, 1140),
        (385, 345),
        (815, 345),
    ]
    fg = _c_connected_bg_removal(neutral_bg, extra_seed_points=seeds, min_fg_component=1000)
    return _apply_clean_alpha_and_decontaminate(arr, fg, halo_mode="bright")


def extract_dark_bg_bonus(src_path: Path) -> Image.Image:
    """Remove somente o fundo preto externo conectado às bordas, mantendo lombada escura e capa intactas."""
    arr = np.array(Image.open(src_path).convert("RGB"), dtype=np.float32)
    bg_candidate = arr.max(axis=2) <= 10.0
    fg = _c_connected_bg_removal(bg_candidate, min_fg_component=5000)
    return _apply_clean_alpha_and_decontaminate(arr, fg, halo_mode="dark")


def _paste_with_soft_shadow(
    canvas: Image.Image,
    item: Image.Image,
    x: int,
    y: int,
    blur_radius: float = 8.0,
    shadow_alpha: float = 0.28,
    offset_y: int = 8,
) -> None:
    """Cola camada RGBA com sombra projetada suave sobre o canvas transparente."""
    alpha = item.getchannel("A")
    shadow_a = alpha.point(lambda p: round(p * shadow_alpha))
    shadow = Image.new("RGBA", item.size, (15, 23, 30, 0))
    shadow.putalpha(shadow_a)

    pad = int(blur_radius * 3) + 4
    padded = Image.new("RGBA", (item.width + pad * 2, item.height + pad * 2), (0, 0, 0, 0))
    padded.paste(shadow, (pad, pad))
    padded = padded.filter(ImageFilter.GaussianBlur(blur_radius))
    canvas.alpha_composite(padded, (x - pad, y - pad + offset_y))
    canvas.alpha_composite(item, (x, y))


def compose_package_mockup(
    hero_rgba: Image.Image, bonus_rgbas: list[Image.Image], size: int = 900
) -> Image.Image:
    """Compõe produto principal em destaque no topo + 4 novos bônus separados na fileira frontal."""
    canvas = Image.new("RGBA", (size, size), (0, 0, 0, 0))

    # 1. Manual principal + 5 fichas atrás no topo/centro (sem sobrepor títulos dos bônus abaixo)
    hero_tight = _crop_tight_rgba(hero_rgba)
    hero_max_w = round(size * 0.80)
    hero_max_h = round(size * 0.65)
    hero_scale = min(hero_max_w / hero_tight.width, hero_max_h / hero_tight.height)
    hero_w = max(1, round(hero_tight.width * hero_scale))
    hero_h = max(1, round(hero_tight.height * hero_scale))
    hero_resized = hero_tight.resize((hero_w, hero_h), Image.Resampling.LANCZOS)
    hero_x = (size - hero_w) // 2
    hero_y = round(size * 0.025)
    _paste_with_soft_shadow(canvas, hero_resized, hero_x, hero_y, blur_radius=10.0, shadow_alpha=0.26, offset_y=10)

    # 2. Quatro novos bônus distribuídos na fileira inferior com separação visível (~24px em 900px)
    side_margin = round(size * 0.035)
    gap = round(size * 0.026)
    n = len(bonus_rgbas)
    slot_max_w = (size - 2 * side_margin - (n - 1) * gap) // n
    slot_max_h = round(size * 0.345)
    bottom_y = size - round(size * 0.03)

    prepared_bonuses: list[Image.Image] = []
    for b_im in bonus_rgbas:
        b_tight = _crop_tight_rgba(b_im)
        b_scale = min(slot_max_w / b_tight.width, slot_max_h / b_tight.height)
        bw = max(1, round(b_tight.width * b_scale))
        bh = max(1, round(b_tight.height * b_scale))
        prepared_bonuses.append(b_tight.resize((bw, bh), Image.Resampling.LANCZOS))

    total_row_w = sum(im.width for im in prepared_bonuses) + gap * (n - 1)
    cursor_x = (size - total_row_w) // 2
    for b_resized in prepared_bonuses:
        by = bottom_y - b_resized.height
        _paste_with_soft_shadow(
            canvas,
            b_resized,
            cursor_x,
            by,
            blur_radius=7.0,
            shadow_alpha=0.34,
            offset_y=6,
        )
        cursor_x += b_resized.width + gap

    return canvas


def build_qa_sheet(outputs: list[Path], qa_path: Path):
    """Gera prancha visual testando os 6 .webp finais sobre fundo verde (#146348), grafite (#152126) e xadrez."""
    cols = 3
    cell_w, cell_h = 340, 340
    rows = len(outputs)
    sheet = Image.new("RGB", (cols * cell_w, rows * cell_h), (255, 255, 255))

    checker = Image.new("RGB", (cell_w, cell_h), (235, 235, 235))
    cdraw = ImageDraw.Draw(checker)
    for y in range(0, cell_h, 16):
        for x in range(0, cell_w, 16):
            if ((x // 16) + (y // 16)) % 2 == 1:
                cdraw.rectangle([x, y, x + 15, y + 15], fill=(205, 205, 205))

    bgs = [
        ("Verde #146348", Image.new("RGB", (cell_w, cell_h), (20, 99, 72))),
        ("Grafite #152126", Image.new("RGB", (cell_w, cell_h), (21, 33, 38))),
        ("Xadrez Alpha", checker),
    ]

    for r_idx, img_path in enumerate(outputs):
        with Image.open(img_path) as im:
            rgba = im.convert("RGBA")
            thumb = rgba.resize((300, 300), Image.Resampling.LANCZOS)
            for c_idx, (bg_name, bg_tile) in enumerate(bgs):
                cell = bg_tile.copy()
                cell.paste(thumb, (20, 24), thumb)
                draw = ImageDraw.Draw(cell)
                lbl = f"{img_path.name} ({rgba.width}x{rgba.height})"
                draw.rectangle([0, 0, cell_w, 22], fill=(15, 23, 42))
                draw.text((8, 5), f"{lbl} | {bg_name}", fill=(255, 255, 255))
                sheet.paste(cell, (c_idx * cell_w, r_idx * cell_h))

    qa_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(qa_path, format="PNG")
    print(f"QA sheet salvo em {qa_path}")


def main():
    parser = argparse.ArgumentParser(description="Prepara os 6 mockups RGBA WebP do Vistoria de Bolso.")
    parser.add_argument("--qa", default="/tmp/qa_mockups.png", help="Caminho para salvar prancha de verificação")
    args = parser.parse_args()

    OUT_IMAGES_DIR.mkdir(parents=True, exist_ok=True)
    generated: list[Path] = []

    hero_rgba_src = extract_hero_mockup(SOURCES_DIR / "Vistoria de bolso_ guia visual-2.png")
    bonus_sources = [
        (
            "01-bonus-antes-de-escolher-o-modelo.webp",
            SOURCES_DIR / "01-bonus-antes-de-escolher-o-modelo-raw.jpg",
        ),
        (
            "02-bonus-nao-seja-enrolado-na-oficina.webp",
            SOURCES_DIR / "02-bonus-nao-seja-enrolado-na-oficina-raw.jpg",
        ),
        (
            "03-bonus-comprei-e-deu-problema.webp",
            SOURCES_DIR / "03-bonus-comprei-e-deu-problema-raw.jpg",
        ),
        (
            "04-bonus-seguro-sem-surpresa.webp",
            SOURCES_DIR / "04-bonus-seguro-sem-surpresa-raw.jpg",
        ),
    ]
    extracted_bonuses = [extract_dark_bg_bonus(src) for _, src in bonus_sources]

    # Remove eventuais arquivos antigos bonus-1..4.webp se ainda existirem
    for old_idx in range(1, 7):
        old_p = OUT_IMAGES_DIR / f"bonus-{old_idx}.webp"
        if old_p.exists():
            old_p.unlink()

    jobs = [
        (
            "hero-mockup.webp",
            fit_on_square_rgba(hero_rgba_src, 1000, pad_ratio=0.025),
        ),
        *[
            (filename, fit_on_square_rgba(b_rgba, 1024, pad_ratio=0.025))
            for (filename, _), b_rgba in zip(bonus_sources, extracted_bonuses)
        ],
    ]

    # Tenta compor package-mockup.webp em 900x900 (fallback para 800x800 se q>=75 estourar 120KB)
    try:
        pkg_900 = compose_package_mockup(hero_rgba_src, extracted_bonuses, size=900)
        w, h, size, q = save_webp_respecting_quality(
            pkg_900,
            OUT_IMAGES_DIR / "package-mockup.webp",
            max_bytes=MAX_BYTES,
            min_quality=75,
            allow_downscale=False,
        )
        pkg_canvas = pkg_900
    except RuntimeError:
        pkg_canvas = compose_package_mockup(hero_rgba_src, extracted_bonuses, size=800)

    jobs.insert(1, ("package-mockup.webp", pkg_canvas))

    print("=== INVENTÁRIO DE MOCKUPS (WEBP RGBA < 122.880 bytes, quality >= 75) ===")
    for filename, canvas in jobs:
        dst = OUT_IMAGES_DIR / filename
        w, h, size, q = save_webp_respecting_quality(
            canvas,
            dst,
            max_bytes=MAX_BYTES,
            min_quality=75,
            allow_downscale=False,
        )
        with Image.open(dst) as check_im:
            rgba = np.array(check_im.convert("RGBA"))
            a = rgba[:, :, 3]
            corner_max = int(max(a[0, 0], a[0, -1], a[-1, 0], a[-1, -1]))
            opaque_pct = float((a >= 245).mean() * 100.0)
            transparent_pct = float((a <= 10).mean() * 100.0)
            assert corner_max <= 10, f"Cantos não estão transparentes em {filename}: {corner_max}"
            assert transparent_pct >= 5.0, f"Pouca transparência detectada em {filename}: {transparent_pct:.1f}%"
            assert opaque_pct >= 15.0, f"Interior opaco baixo em {filename}: {opaque_pct:.1f}%"
        print(
            f"OK  {dst.relative_to(ROOT_DIR)} | {w}x{h} | RGBA | q={q} | "
            f"{size} bytes ({size / 1024:.1f} KB) | transp={transparent_pct:.1f}% opaco={opaque_pct:.1f}%"
        )
        generated.append(dst)

    if args.qa:
        build_qa_sheet(generated, Path(args.qa))


if __name__ == "__main__":
    main()
