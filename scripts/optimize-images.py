#!/usr/bin/env python3
"""Otimiza imagens para .webp (< 120KB), preservando ou removendo apenas o fundo externo."""

import argparse
import sys
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps
from scipy import ndimage

SUPPORTED_EXTS = {".png", ".jpg", ".jpeg", ".webp", ".bmp", ".tiff"}
MAX_BYTES_DEFAULT = 120 * 1024


def has_real_alpha(img: Image.Image) -> bool:
    if img.mode in ("RGBA", "LA") or (img.mode == "P" and "transparency" in img.info):
        rgba = img.convert("RGBA")
        alpha = rgba.getchannel("A")
        extrema = alpha.getextrema()
        return extrema[0] < 255
    return False


def remove_outer_background_rgba(
    img: Image.Image,
    tolerance: float = 28.0,
    max_warmth: float = 4.0,
    min_luma: float = 165.0,
    decontaminate: bool = True,
) -> Image.Image:
    """Remove somente o fundo externo conectado às bordas, preservando branco interno fechado."""
    rgba = np.array(img.convert("RGBA"), dtype=np.float32)
    rgb = rgba[:, :, :3]
    h, w, _ = rgb.shape

    border_pixels = np.concatenate(
        [
            rgb[0, :],
            rgb[-1, :],
            rgb[:, 0],
            rgb[:, -1],
        ],
        axis=0,
    )
    bg_ref = np.median(border_pixels, axis=0)

    chroma = rgb.max(axis=2) - rgb.min(axis=2)
    warmth = rgb[:, :, 0] - rgb[:, :, 2]
    luma = rgb.mean(axis=2)

    # Gradiente local para impedir que flood-fill atravesse contornos de livros/fichas
    gx = np.abs(np.diff(luma, axis=1, prepend=luma[:, :1]))
    gy = np.abs(np.diff(luma, axis=0, prepend=luma[:1, :]))
    grad = np.maximum(gx, gy)

    dist_ref = np.linalg.norm(rgb - bg_ref[None, None, :], axis=2)

    # Um pixel é candidato a fundo externo se for suficientemente neutro/frio, claro e distante de bordas fortes
    bg_candidate = (
        (dist_ref <= tolerance * 2.2)
        & (warmth <= max_warmth)
        & (chroma <= max(18.0, tolerance * 0.7))
        & (luma >= min_luma)
        & (grad <= 16.0)
    )

    # Flood-fill a partir de todos os pixels de borda que são candidatos
    visited = np.zeros((h, w), dtype=bool)
    q = deque()
    for x in range(w):
        if bg_candidate[0, x]:
            visited[0, x] = True
            q.append((0, x))
        if bg_candidate[h - 1, x] and not visited[h - 1, x]:
            visited[h - 1, x] = True
            q.append((h - 1, x))
    for y in range(h):
        if bg_candidate[y, 0] and not visited[y, 0]:
            visited[y, 0] = True
            q.append((y, 0))
        if bg_candidate[y, w - 1] and not visited[y, w - 1]:
            visited[y, w - 1] = True
            q.append((y, w - 1))

    # Permite caminhar quando o pixel vizinho também é candidato de fundo e tem transição suave
    while q:
        cy, cx = q.popleft()
        cur = rgb[cy, cx]
        for dy, dx in ((-1, 0), (1, 0), (0, -1), (0, 1)):
            ny, nx = cy + dy, cx + dx
            if 0 <= ny < h and 0 <= nx < w and not visited[ny, nx]:
                if not bg_candidate[ny, nx]:
                    continue
                if np.max(np.abs(rgb[ny, nx] - cur)) <= tolerance * 0.65:
                    visited[ny, nx] = True
                    q.append((ny, nx))

    fg = ~visited
    # Fecha pequenos furos isolados dentro de ilhas de foreground
    fg = ndimage.binary_fill_holes(fg)

    # Anti-alias leve na borda externa do alpha (1.2px)
    dist_out = ndimage.distance_transform_edt(~fg)
    dist_in = ndimage.distance_transform_edt(fg)
    alpha = np.where(fg, 255.0, 0.0)
    edge_band = (dist_out > 0) & (dist_out <= 1.2)
    alpha = np.where(edge_band, np.clip((1.2 - dist_out) / 1.2 * 180.0, 0, 180), alpha)

    # Suavização sutil da fronteira
    inside_edge = (dist_in > 0) & (dist_in <= 1.2)
    if decontaminate:
        # Remove halo claro puxando a cor dos pixels de borda para a vizinhança interna opaca
        eroded = ndimage.binary_erosion(fg, iterations=2)
        if np.any(eroded):
            _, nearest_idx = ndimage.distance_transform_edt(~eroded, return_indices=True)
            border_clean = inside_edge | edge_band
            rgb_clean = rgb.copy()
            # Descontaminação leve apenas quando o pixel de borda é muito mais claro que seu interior próximo
            inner_rgb = rgb[nearest_idx[0], nearest_idx[1]]
            too_bright = np.sum(rgb - inner_rgb, axis=2) > 45.0
            blend_mask = border_clean & too_bright
            rgb_clean[blend_mask] = 0.35 * rgb[blend_mask] + 0.65 * inner_rgb[blend_mask]
            rgb = rgb_clean

    out = np.dstack([np.clip(rgb, 0, 255), np.clip(alpha, 0, 255)]).astype(np.uint8)
    return Image.fromarray(out, mode="RGBA")


def save_webp_respecting_quality(
    img: Image.Image,
    dst_path: Path,
    max_bytes: int,
    min_quality: int = 75,
    allow_downscale: bool = True,
) -> tuple[int, int, int, int]:
    dst_path.parent.mkdir(parents=True, exist_ok=True)
    current = img
    scale_attempts = 6 if allow_downscale else 1

    for _ in range(scale_attempts):
        qualities = [q for q in (90, 86, 82, 78, 76, 75, 72, 68, 62, 55, 48) if q >= min_quality]
        if not qualities:
            qualities = [min_quality]
        for quality in qualities:
            current.save(dst_path, format="WEBP", quality=quality, method=6, exact=True if current.mode == "RGBA" else False)
            size = dst_path.stat().st_size
            if size < max_bytes:
                return current.width, current.height, size, quality

        if not allow_downscale:
            break
        new_w = max(240, round(current.width * 0.90))
        new_h = max(240, round(current.height * 0.90))
        if new_w == current.width and new_h == current.height:
            break
        current = img.resize((new_w, new_h), Image.Resampling.LANCZOS)

    final_size = dst_path.stat().st_size
    raise RuntimeError(
        f"Não foi possível reduzir {dst_path.name} para < {max_bytes} bytes mantendo quality >= {min_quality} (ficou {final_size} bytes em {current.width}x{current.height})"
    )


def optimize_file(
    src_path: Path,
    dst_path: Path,
    max_kb: int,
    max_width: int,
    remove_outer_bg: bool = False,
    bg_tolerance: float = 28.0,
    min_quality: int = 75,
    allow_downscale: bool = True,
) -> tuple[int, int, int, int, str]:
    max_bytes = max_kb * 1024 if max_kb != 120 else MAX_BYTES_DEFAULT
    with Image.open(src_path) as raw:
        img = ImageOps.exif_transpose(raw)
        if remove_outer_bg and not has_real_alpha(img):
            img = remove_outer_background_rgba(img, tolerance=bg_tolerance)
            keep_alpha = True
        else:
            keep_alpha = has_real_alpha(img)

        img = img.convert("RGBA" if keep_alpha else "RGB")

        if img.width > max_width:
            new_h = max(1, round(img.height * (max_width / img.width)))
            img = img.resize((max_width, new_h), Image.Resampling.LANCZOS)

        w, h, size, q = save_webp_respecting_quality(
            img,
            dst_path,
            max_bytes=max_bytes,
            min_quality=min_quality,
            allow_downscale=allow_downscale,
        )
        return w, h, size, q, img.mode


def main():
    parser = argparse.ArgumentParser(description="Converte e otimiza imagens para .webp leve (< 120KB).")
    parser.add_argument("input_dir", help="Arquivo ou diretório de entrada")
    parser.add_argument("output_dir", help="Diretório de saída")
    parser.add_argument("--max-kb", type=int, default=120, help="Limite máximo em KB (padrão: 120)")
    parser.add_argument("--max-width", type=int, default=1200, help="Largura máxima em px (padrão: 1200)")
    parser.add_argument("--min-quality", type=int, default=75, help="Piso mínimo de qualidade WebP (padrão: 75)")
    parser.add_argument("--remove-outer-bg", action="store_true", help="Remove apenas o fundo externo conectado às bordas")
    parser.add_argument("--bg-tolerance", type=float, default=28.0, help="Tolerância de cor para remoção de fundo externo")
    parser.add_argument("--recursive", action="store_true", help="Processar subpastas mantendo estrutura")
    args = parser.parse_args()

    src = Path(args.input_dir)
    out = Path(args.output_dir)

    if not src.exists():
        print(f"[optimize-images] Caminho não encontrado: {src}", file=sys.stderr)
        sys.exit(1)

    if src.is_file():
        files = [(src, out / f"{src.stem}.webp")]
    else:
        iterator = src.rglob("*") if args.recursive else src.iterdir()
        files = []
        for item in sorted(iterator):
            if item.is_file() and item.suffix.lower() in SUPPORTED_EXTS:
                rel = item.relative_to(src) if args.recursive else Path(item.name)
                files.append((item, (out / rel).with_suffix(".webp")))

    if not files:
        print(f"[optimize-images] Nenhuma imagem encontrada em {src}")
        return

    failed = 0
    for in_file, out_file in files:
        try:
            w, h, size_b, q, mode = optimize_file(
                in_file,
                out_file,
                args.max_kb,
                args.max_width,
                remove_outer_bg=args.remove_outer_bg,
                bg_tolerance=args.bg_tolerance,
                min_quality=args.min_quality,
            )
            print(f"OK  {out_file} ({w}x{h} {mode} q={q}) -> {size_b} bytes ({size_b / 1024:.1f} KB)")
        except Exception as exc:
            print(f"ERR {in_file}: {exc}", file=sys.stderr)
            failed += 1

    if failed:
        sys.exit(1)


if __name__ == "__main__":
    main()
