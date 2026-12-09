#!/usr/bin/env python3
"""Prepara os 6 mockups transparentes (.webp RGBA < 122.880 bytes) da pasta sources/mockups/."""

import argparse
import importlib.util
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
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


def fit_on_square_rgba(img: Image.Image, target_size: int, pad_ratio: float = 0.03) -> Image.Image:
    """Recorta o bounding box útil e centraliza proporcionalmente no canvas RGBA quadrado."""
    arr = np.array(img.convert("RGBA"))
    alpha = arr[:, :, 3]
    ys, xs = np.where(alpha > 12)
    if len(xs) == 0 or len(ys) == 0:
        raise RuntimeError("Imagem resultou totalmente transparente após recorte.")
    x0, x1 = int(xs.min()), int(xs.max()) + 1
    y0, y1 = int(ys.min()), int(ys.max()) + 1
    cropped = Image.fromarray(arr[y0:y1, x0:x1], mode="RGBA")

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
    return _apply_clean_alpha_and_decontaminate(arr, fg)


def extract_package_mockup(src_path: Path) -> Image.Image:
    """Remove estúdio cinza, pedestal lateral/vãos e reflexo inferior mantendo livro, 5 fichas e 4 bônus intactos."""
    arr = np.array(Image.open(src_path).convert("RGB"), dtype=np.float32)
    h, w, _ = arr.shape
    chroma = arr.max(axis=2) - arr.min(axis=2)
    warmth = arr[:, :, 0] - arr[:, :, 2]
    luma = arr.mean(axis=2)

    gx = np.abs(np.diff(luma, axis=1, prepend=luma[:, :1]))
    gy = np.abs(np.diff(luma, axis=0, prepend=luma[:1, :]))
    grad = np.maximum(gx, gy)

    neutral_studio = (warmth <= 2.5) & (chroma <= 18.0) & (luma >= 150.0) & (grad <= 18.0)

    reflection_zone = np.zeros((h, w), dtype=bool)
    reflection_zone[1962:, :] = (luma[1962:, :] >= 135.0) & (chroma[1962:, :] <= 36.0)

    bg_candidate = neutral_studio | reflection_zone

    # Sementes nos vãos fechados do pedestal/painel atrás entre os 4 livros e fichas laterais
    seeds = [
        (210, 1550),
        (1860, 1550),
        (640, 1550),
        (640, 1680),
        (1023, 1550),
        (1023, 1680),
        (1408, 1550),
        (1408, 1680),
        (1418, 950),
        (1410, 1360),
    ]
    fg = _c_connected_bg_removal(bg_candidate, extra_seed_points=seeds, min_fg_component=2000)
    return _apply_clean_alpha_and_decontaminate(arr, fg)


def _apply_clean_alpha_and_decontaminate(rgb: np.ndarray, fg: np.ndarray) -> Image.Image:
    # Suavização subpixel de 1px na borda + descontaminação de halo claro externo
    dist_out = ndimage.distance_transform_edt(~fg)
    dist_in = ndimage.distance_transform_edt(fg)

    alpha = np.where(fg, 255.0, 0.0)
    outer_aa = (dist_out > 0) & (dist_out <= 1.2)
    alpha = np.where(outer_aa, np.clip((1.2 - dist_out) / 1.2 * 165.0, 0, 165), alpha)

    # Descontamina bordas onde o pixel herdou luminosidade do fundo branco/cinza
    eroded = ndimage.binary_erosion(fg, iterations=3)
    rgb_out = rgb.copy()
    if np.any(eroded):
        _, nearest_idx = ndimage.distance_transform_edt(~eroded, return_indices=True)
        inner_rgb = rgb[nearest_idx[0], nearest_idx[1]]
        border_band = ((dist_in > 0) & (dist_in <= 1.6)) | outer_aa
        too_bright = np.sum(rgb - inner_rgb, axis=2) > 40.0
        fix = border_band & too_bright
        rgb_out[fix] = 0.25 * rgb[fix] + 0.75 * inner_rgb[fix]

    out = np.dstack([np.clip(rgb_out, 0, 255), np.clip(alpha, 0, 255)]).astype(np.uint8)
    return Image.fromarray(out, mode="RGBA")


def build_qa_sheet(outputs: list[Path], qa_path: Path):
    """Gera prancha visual testando os 6 .webp finais sobre fundo verde (#146348), grafite (#152126) e xadrez."""
    cols = 3
    cell_w, cell_h = 340, 340
    rows = len(outputs)
    sheet = Image.new("RGB", (cols * cell_w, rows * cell_h), (255, 255, 255))

    # Prepara tile xadrez 16x16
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

    jobs = [
        (
            "hero-mockup.webp",
            1000,
            lambda: fit_on_square_rgba(
                extract_hero_mockup(SOURCES_DIR / "Vistoria de bolso_ guia visual-2.png"),
                1000,
                pad_ratio=0.025,
            ),
        ),
        (
            "package-mockup.webp",
            800,
            lambda: fit_on_square_rgba(
                extract_package_mockup(SOURCES_DIR / "Gemini_Generated_Image_lgplqdlgplqdlgpl.jpeg"),
                800,
                pad_ratio=0.025,
            ),
        ),
        (
            "bonus-1.webp",
            700,
            lambda: fit_on_square_rgba(Image.open(SOURCES_DIR / "02-bonus-checklist.png"), 700, pad_ratio=0.03),
        ),
        (
            "bonus-2.webp",
            700,
            lambda: fit_on_square_rgba(Image.open(SOURCES_DIR / "03-bonus-roteiro.png"), 700, pad_ratio=0.03),
        ),
        (
            "bonus-3.webp",
            700,
            lambda: fit_on_square_rgba(Image.open(SOURCES_DIR / "04-bonus-profissional.png"), 700, pad_ratio=0.03),
        ),
        (
            "bonus-4.webp",
            700,
            lambda: fit_on_square_rgba(Image.open(SOURCES_DIR / "05-bonus-editavel.png"), 700, pad_ratio=0.03),
        ),
    ]

    print("=== INVENTÁRIO DE MOCKUPS (WEBP RGBA < 122.880 bytes, quality >= 75) ===")
    for filename, dim, builder in jobs:
        canvas = builder()
        dst = OUT_IMAGES_DIR / filename
        w, h, size, q = save_webp_respecting_quality(
            canvas,
            dst,
            max_bytes=MAX_BYTES,
            min_quality=75,
            allow_downscale=False,
        )
        # Checagem real do alpha após decodificação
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
