#!/usr/bin/env python3
"""Gera assets demonstrativos de alta qualidade (mockups transparentes .webp < 120KB e ilustrações das 10 fichas)."""

import base64
import html
import io
import json
import os
from pathlib import Path
from PIL import Image
from playwright.sync_api import sync_playwright

ROOT_DIR = Path(__file__).resolve().parent.parent
CONFIG_DIR = ROOT_DIR / "config"
SALES_IMAGES_DIR = ROOT_DIR / "pagina-vendas" / "public" / "images"
FICHAS_DIR = ROOT_DIR / "webapp" / "public" / "assets" / "fichas"

CHROME_PATH = "/usr/bin/google-chrome"


def load_json(name: str) -> dict:
    return json.loads((CONFIG_DIR / name).read_text("utf-8"))


def save_webp_under_limit(png_bytes: bytes, dst_path: Path, max_kb: int = 118, keep_alpha: bool = True) -> tuple[int, int, int]:
    max_bytes = max_kb * 1024
    dst_path.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(io.BytesIO(png_bytes)) as raw:
        img = raw.convert("RGBA" if keep_alpha else "RGB")
        current = img
        for _ in range(7):
            for quality in (88, 82, 76, 70, 62, 54, 46, 38):
                current.save(dst_path, format="WEBP", quality=quality, method=6)
                size = dst_path.stat().st_size
                if size < max_bytes:
                    return current.width, current.height, size
            new_w = max(280, round(current.width * 0.88))
            new_h = max(220, round(current.height * 0.88))
            current = img.resize((new_w, new_h), Image.Resampling.LANCZOS)
        raise RuntimeError(f"Imagem excedeu {max_kb}KB: {dst_path}")


def launch_browser(playwright):
    kwargs = {"headless": True, "args": ["--no-sandbox", "--disable-dev-shm-usage"]}
    if os.path.exists(CHROME_PATH):
        kwargs["executable_path"] = CHROME_PATH
    return playwright.chromium.launch(**kwargs)


def make_ficha_svg(card_id: str, is_ok: bool, theme: dict) -> str:
    ok_c = theme["colors"]["statusOk"]
    err_c = theme["colors"]["statusDefect"]
    accent = ok_c if is_ok else err_c
    bg_grad = "#ecfdf5" if is_ok else "#fef2f2"

    scenes = {
        "01": {
            "ok": f"""
              <rect x="70" y="95" width="660" height="330" rx="22" fill="#e2e8f0" stroke="#94a3b8" stroke-width="4"/>
              <path d="M160 150 L640 150 L640 370 L160 370 Z" fill="#cbd5e1" stroke="#64748b" stroke-width="3"/>
              <circle cx="300" cy="260" r="64" fill="#94a3b8" stroke="#475569" stroke-width="5"/>
              <polygon points="300,214 340,237 340,283 300,306 260,283 260,237" fill="#cbd5e1" stroke="#334155" stroke-width="4"/>
              <circle cx="515" cy="260" r="64" fill="#94a3b8" stroke="#475569" stroke-width="5"/>
              <polygon points="515,214 555,237 555,283 515,306 475,283 475,237" fill="#cbd5e1" stroke="#334155" stroke-width="4"/>
              <circle cx="300" cy="260" r="90" fill="none" stroke="{ok_c}" stroke-width="5" stroke-dasharray="10 6"/>
            """,
            "def": f"""
              <rect x="70" y="95" width="660" height="330" rx="22" fill="#e2e8f0" stroke="#94a3b8" stroke-width="4"/>
              <path d="M160 150 L640 150 L640 370 L160 370 Z" fill="#cbd5e1" stroke="#64748b" stroke-width="3"/>
              <circle cx="300" cy="260" r="76" fill="#991b1b" opacity="0.28"/>
              <circle cx="300" cy="260" r="62" fill="#b45309" stroke="#7c2d12" stroke-width="5"/>
              <polygon points="300,214 340,237 340,283 300,306 260,283 260,237" fill="#d97706" stroke="#451a03" stroke-width="5"/>
              <path d="M262 232 L276 244 M336 276 L322 288" stroke="#fef08a" stroke-width="6" stroke-linecap="round"/>
              <circle cx="515" cy="260" r="62" fill="#94a3b8" stroke="#7f1d1d" stroke-width="5"/>
              <path d="M445 215 Q480 185 555 205 Q585 260 550 320" fill="none" stroke="{err_c}" stroke-width="10" stroke-linecap="round"/>
              <circle cx="300" cy="260" r="92" fill="none" stroke="{err_c}" stroke-width="5" stroke-dasharray="10 6"/>
            """
        },
        "02": {
            "ok": f"""
              <rect x="60" y="90" width="680" height="340" rx="18" fill="#f1f5f9" stroke="#94a3b8" stroke-width="4"/>
              <path d="M100 180 L700 180 L700 350 L100 350 Z" fill="#e2e8f0"/>
              <path d="M110 265 C220 262 340 268 460 264 C560 262 630 266 690 265" fill="none" stroke="#64748b" stroke-width="26" stroke-linecap="round"/>
              <path d="M110 265 C220 262 340 268 460 264 C560 262 630 266 690 265" fill="none" stroke="#94a3b8" stroke-width="10" stroke-linecap="round"/>
              <rect x="190" y="215" width="420" height="100" rx="14" fill="none" stroke="{ok_c}" stroke-width="5" stroke-dasharray="10 6"/>
            """,
            "def": f"""
              <rect x="60" y="90" width="680" height="340" rx="18" fill="#fef3c7" stroke="#b45309" stroke-width="4"/>
              <path d="M100 180 L700 180 L700 350 L100 350 Z" fill="#fde68a"/>
              <path d="M120 250 L270 285 L360 230 L495 290 L670 245" fill="none" stroke="#d97706" stroke-width="34" stroke-linecap="round" stroke-linejoin="round"/>
              <path d="M150 220 L240 295 M290 215 L360 300 M440 225 L520 305" stroke="#92400e" stroke-width="4"/>
              <rect x="190" y="205" width="420" height="120" rx="14" fill="none" stroke="{err_c}" stroke-width="5" stroke-dasharray="10 6"/>
            """
        },
        "03": {
            "ok": f"""
              <rect x="210" y="75" width="380" height="370" rx="56" fill="#ffffff" stroke="#94a3b8" stroke-width="6"/>
              <rect x="230" y="200" width="340" height="225" rx="40" fill="#f472b6" opacity="0.72"/>
              <rect x="330" y="42" width="140" height="44" rx="10" fill="#1e293b"/>
              <line x1="215" y1="185" x2="275" y2="185" stroke="#0f172a" stroke-width="5"/>
              <text x="285" y="191" font-family="Inter,sans-serif" font-size="18" font-weight="800" fill="#0f172a">MAX</text>
              <line x1="215" y1="305" x2="275" y2="305" stroke="#0f172a" stroke-width="5"/>
              <text x="285" y="311" font-family="Inter,sans-serif" font-size="18" font-weight="800" fill="#0f172a">MIN</text>
              <circle cx="430" cy="285" r="78" fill="none" stroke="{ok_c}" stroke-width="5" stroke-dasharray="10 6"/>
            """,
            "def": f"""
              <rect x="210" y="75" width="380" height="370" rx="56" fill="#fef3c7" stroke="#78350f" stroke-width="6"/>
              <rect x="230" y="170" width="340" height="255" rx="40" fill="#78350f" opacity="0.88"/>
              <ellipse cx="360" cy="220" rx="85" ry="26" fill="#b45309"/>
              <ellipse cx="445" cy="275" rx="68" ry="22" fill="#451a03"/>
              <rect x="330" y="42" width="140" height="44" rx="10" fill="#451a03"/>
              <circle cx="410" cy="260" r="88" fill="none" stroke="{err_c}" stroke-width="5" stroke-dasharray="10 6"/>
            """
        },
        "04": {
            "ok": f"""
              <rect x="110" y="110" width="580" height="300" rx="26" fill="#475569" stroke="#1e293b" stroke-width="6"/>
              <rect x="135" y="135" width="530" height="250" rx="18" fill="#64748b"/>
              <rect x="120" y="388" width="560" height="22" rx="6" fill="#cbd5e1" stroke="#475569" stroke-width="3"/>
              <circle cx="210" cy="190" r="18" fill="#cbd5e1"/><circle cx="590" cy="190" r="18" fill="#cbd5e1"/>
              <circle cx="210" cy="330" r="18" fill="#cbd5e1"/><circle cx="590" cy="330" r="18" fill="#cbd5e1"/>
              <rect x="155" y="370" width="490" height="54" rx="12" fill="none" stroke="{ok_c}" stroke-width="5" stroke-dasharray="10 6"/>
            """,
            "def": f"""
              <rect x="110" y="110" width="580" height="300" rx="26" fill="#334155" stroke="#1e293b" stroke-width="6"/>
              <rect x="135" y="135" width="530" height="250" rx="18" fill="#475569"/>
              <path d="M180 390 Q240 445 290 420 Q360 455 430 412 Q510 460 580 405 L580 385 L180 385 Z" fill="#1c1917"/>
              <circle cx="255" cy="435" r="14" fill="#0f172a"/><circle cx="485" cy="442" r="16" fill="#0f172a"/>
              <rect x="155" y="365" width="490" height="90" rx="14" fill="none" stroke="{err_c}" stroke-width="5" stroke-dasharray="10 6"/>
            """
        },
        "05": {
            "ok": f"""
              <rect x="220" y="60" width="360" height="400" rx="34" fill="#1e293b" stroke="#0f172a" stroke-width="6"/>
              <line x1="295" y1="68" x2="295" y2="452" stroke="#64748b" stroke-width="14"/>
              <line x1="400" y1="68" x2="400" y2="452" stroke="#64748b" stroke-width="16"/>
              <line x1="505" y1="68" x2="505" y2="452" stroke="#64748b" stroke-width="14"/>
              <rect x="235" y="160" width="330" height="190" rx="16" fill="none" stroke="{ok_c}" stroke-width="5" stroke-dasharray="10 6"/>
            """,
            "def": f"""
              <rect x="220" y="60" width="360" height="400" rx="34" fill="#1e293b" stroke="#0f172a" stroke-width="6"/>
              <rect x="226" y="66" width="115" height="388" rx="22" fill="#475569"/>
              <line x1="400" y1="68" x2="400" y2="452" stroke="#64748b" stroke-width="14"/>
              <line x1="505" y1="68" x2="505" y2="452" stroke="#64748b" stroke-width="14"/>
              <rect x="218" y="130" width="135" height="250" rx="14" fill="none" stroke="{err_c}" stroke-width="6" stroke-dasharray="10 6"/>
            """
        },
        "06": {
            "ok": f"""
              <rect x="90" y="210" width="160" height="100" rx="12" fill="#475569"/>
              <rect x="550" y="210" width="160" height="100" rx="12" fill="#475569"/>
              <path d="M250 185 L295 140 L345 185 L395 140 L445 185 L495 140 L550 185 L550 335 L495 380 L445 335 L395 380 L345 335 L295 380 L250 335 Z" fill="#1e293b" stroke="#0f172a" stroke-width="5"/>
              <rect x="242" y="175" width="18" height="170" rx="6" fill="#94a3b8"/>
              <rect x="540" y="175" width="18" height="170" rx="6" fill="#94a3b8"/>
              <rect x="235" y="125" width="330" height="270" rx="20" fill="none" stroke="{ok_c}" stroke-width="5" stroke-dasharray="10 6"/>
            """,
            "def": f"""
              <rect x="90" y="210" width="160" height="100" rx="12" fill="#475569"/>
              <rect x="550" y="210" width="160" height="100" rx="12" fill="#475569"/>
              <path d="M250 185 L310 145 L350 230 L420 155 L485 200 L550 185 L550 335 L480 375 L410 305 L340 370 L250 335 Z" fill="#1e293b" stroke="#0f172a" stroke-width="5"/>
              <path d="M345 215 Q400 265 445 320 Q390 365 325 305 Z" fill="#09090b" stroke="{err_c}" stroke-width="4"/>
              <circle cx="385" cy="275" r="88" fill="none" stroke="{err_c}" stroke-width="5" stroke-dasharray="10 6"/>
            """
        },
        "07": {
            "ok": f"""
              <circle cx="400" cy="260" r="175" fill="none" stroke="#1e293b" stroke-width="46"/>
              <circle cx="400" cy="260" r="175" fill="none" stroke="#334155" stroke-width="34" stroke-dasharray="4 6"/>
              <circle cx="400" cy="260" r="64" fill="#334155"/>
              <line x1="245" y1="260" x2="345" y2="260" stroke="#1e293b" stroke-width="32"/>
              <line x1="455" y1="260" x2="555" y2="260" stroke="#1e293b" stroke-width="32"/>
              <line x1="400" y1="315" x2="400" y2="415" stroke="#1e293b" stroke-width="32"/>
              <circle cx="242" cy="188" r="56" fill="none" stroke="{ok_c}" stroke-width="5" stroke-dasharray="10 6"/>
            """,
            "def": f"""
              <circle cx="400" cy="260" r="175" fill="none" stroke="#1e293b" stroke-width="46"/>
              <path d="M225 250 A175 175 0 0 1 325 102" fill="none" stroke="#d4d4d8" stroke-width="44" stroke-linecap="round"/>
              <path d="M240 205 L285 155 M255 225 L305 175" stroke="#78716c" stroke-width="8"/>
              <circle cx="400" cy="260" r="64" fill="#334155"/>
              <line x1="245" y1="260" x2="345" y2="260" stroke="#1e293b" stroke-width="32"/>
              <line x1="455" y1="260" x2="555" y2="260" stroke="#1e293b" stroke-width="32"/>
              <line x1="400" y1="315" x2="400" y2="415" stroke="#1e293b" stroke-width="32"/>
              <circle cx="262" cy="175" r="76" fill="none" stroke="{err_c}" stroke-width="5" stroke-dasharray="10 6"/>
            """
        },
        "08": {
            "ok": f"""
              <rect x="115" y="100" width="570" height="320" rx="44" fill="#0f172a" stroke="#334155" stroke-width="8"/>
              <circle cx="255" cy="260" r="95" fill="#1e293b" stroke="#475569" stroke-width="5"/>
              <circle cx="545" cy="260" r="95" fill="#1e293b" stroke="#475569" stroke-width="5"/>
              <rect x="220" y="210" width="70" height="44" rx="8" fill="#f59e0b"/>
              <text x="255" y="239" text-anchor="middle" font-family="Inter,sans-serif" font-size="18" font-weight="900" fill="#0f172a">ABS</text>
              <circle cx="545" cy="232" r="24" fill="#ef4444"/>
              <text x="545" y="238" text-anchor="middle" font-family="Inter,sans-serif" font-size="13" font-weight="900" fill="#ffffff">AIRBAG</text>
              <rect x="362" y="165" width="76" height="42" rx="8" fill="#ef4444"/>
              <text x="400" y="193" text-anchor="middle" font-family="Inter,sans-serif" font-size="16" font-weight="900" fill="#ffffff">BAT</text>
              <rect x="195" y="155" width="410" height="125" rx="16" fill="none" stroke="{ok_c}" stroke-width="5" stroke-dasharray="10 6"/>
            """,
            "def": f"""
              <rect x="115" y="100" width="570" height="320" rx="44" fill="#0f172a" stroke="#334155" stroke-width="8"/>
              <circle cx="255" cy="260" r="95" fill="#1e293b" stroke="#475569" stroke-width="5"/>
              <circle cx="545" cy="260" r="95" fill="#1e293b" stroke="#475569" stroke-width="5"/>
              <rect x="220" y="210" width="70" height="44" rx="8" fill="#334155" opacity="0.4"/>
              <text x="255" y="239" text-anchor="middle" font-family="Inter,sans-serif" font-size="18" font-weight="900" fill="#475569">ABS</text>
              <circle cx="545" cy="232" r="24" fill="#334155" opacity="0.4"/>
              <text x="545" y="238" text-anchor="middle" font-family="Inter,sans-serif" font-size="13" font-weight="900" fill="#475569">AIRBAG</text>
              <rect x="362" y="165" width="76" height="42" rx="8" fill="#ef4444"/>
              <text x="400" y="193" text-anchor="middle" font-family="Inter,sans-serif" font-size="16" font-weight="900" fill="#ffffff">BAT</text>
              <circle cx="545" cy="232" r="56" fill="none" stroke="{err_c}" stroke-width="5" stroke-dasharray="10 6"/>
            """
        },
        "09": {
            "ok": f"""
              <rect x="100" y="135" width="600" height="250" rx="22" fill="#e2e8f0" stroke="#64748b" stroke-width="5"/>
              <rect x="145" y="200" width="510" height="110" rx="14" fill="#cbd5e1" stroke="#475569" stroke-width="3"/>
              <text x="400" y="268" text-anchor="middle" font-family="monospace" font-size="36" font-weight="900" letter-spacing="4" fill="#0f172a">9BWZZZ377VT004251</text>
              <rect x="132" y="186" width="536" height="138" rx="16" fill="none" stroke="{ok_c}" stroke-width="5" stroke-dasharray="10 6"/>
            """,
            "def": f"""
              <rect x="100" y="135" width="600" height="250" rx="22" fill="#d6d3d1" stroke="#78350f" stroke-width="5"/>
              <rect x="145" y="200" width="510" height="110" rx="14" fill="#b45309" opacity="0.48" stroke="#78350f" stroke-width="3"/>
              <text x="400" y="268" text-anchor="middle" font-family="monospace" font-size="36" font-weight="900" letter-spacing="4" fill="#451a03" opacity="0.55">9BW##Z3??VT00##51</text>
              <path d="M180 220 Q280 290 390 230 Q500 285 610 215" fill="none" stroke="#92400e" stroke-width="18" opacity="0.65"/>
              <rect x="132" y="186" width="536" height="138" rx="16" fill="none" stroke="{err_c}" stroke-width="5" stroke-dasharray="10 6"/>
            """
        },
        "10": {
            "ok": f"""
              <rect x="145" y="80" width="510" height="360" rx="26" fill="#ffffff" stroke="#cbd5e1" stroke-width="5"/>
              <rect x="145" y="80" width="510" height="72" rx="26" fill="#059669"/>
              <text x="400" y="125" text-anchor="middle" font-family="Inter,sans-serif" font-size="24" font-weight="900" fill="#ffffff">LAUDO APROVADO • NADA CONSTA</text>
              <rect x="190" y="190" width="420" height="52" rx="12" fill="#ecfdf5" stroke="{ok_c}" stroke-width="2"/>
              <text x="215" y="223" font-family="Inter,sans-serif" font-size="20" font-weight="800" fill="#065f46">✓ TITULARIDADE CONFIRMADA</text>
              <rect x="190" y="260" width="420" height="52" rx="12" fill="#ecfdf5" stroke="{ok_c}" stroke-width="2"/>
              <text x="215" y="293" font-family="Inter,sans-serif" font-size="20" font-weight="800" fill="#065f46">✓ SEM RESTRIÇÃO / SINISTRO</text>
              <rect x="190" y="330" width="420" height="52" rx="12" fill="#ecfdf5" stroke="{ok_c}" stroke-width="2"/>
              <text x="215" y="363" font-family="Inter,sans-serif" font-size="20" font-weight="800" fill="#065f46">✓ REGISTROS OFICIAIS CONFEREM</text>
            """,
            "def": f"""
              <rect x="145" y="80" width="510" height="360" rx="26" fill="#ffffff" stroke="#fca5a5" stroke-width="5"/>
              <rect x="145" y="80" width="510" height="72" rx="26" fill="#dc2626"/>
              <text x="400" y="125" text-anchor="middle" font-family="Inter,sans-serif" font-size="24" font-weight="900" fill="#ffffff">ALERTA DE RISCO • DIVERGÊNCIA</text>
              <rect x="190" y="190" width="420" height="52" rx="12" fill="#fef2f2" stroke="{err_c}" stroke-width="2"/>
              <text x="215" y="223" font-family="Inter,sans-serif" font-size="19" font-weight="800" fill="#991b1b">✕ CONTA PIX NÃO É DO TITULAR</text>
              <rect x="190" y="260" width="420" height="52" rx="12" fill="#fef2f2" stroke="{err_c}" stroke-width="2"/>
              <text x="215" y="293" font-family="Inter,sans-serif" font-size="19" font-weight="800" fill="#991b1b">✕ RESTRIÇÃO / APONTAMENTO ATIVO</text>
              <rect x="190" y="330" width="420" height="52" rx="12" fill="#fef2f2" stroke="{err_c}" stroke-width="2"/>
              <text x="215" y="363" font-family="Inter,sans-serif" font-size="19" font-weight="800" fill="#991b1b">✕ NÃO TRANSFIRA ANTES DE CONFERIR</text>
            """
        }
    }
    scene_svg = scenes.get(card_id, scenes["01"])["ok" if is_ok else "def"]
    return f"""
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520" width="800" height="520">
      <rect width="800" height="520" fill="{bg_grad}"/>
      <g opacity="0.18"><circle cx="90" cy="70" r="140" fill="{accent}"/><circle cx="740" cy="480" r="160" fill="{accent}"/></g>
      {scene_svg}
    </svg>
    """


def build_hero_mockup_html(theme: dict, sales: dict) -> str:
    c = theme["colors"]
    ok_c = c["statusOk"]
    err_c = c["statusDefect"]
    primary = c["primary"]
    accent = c["accent"]
    cta = c["ctaGreen"]
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>
      *{{box-sizing:border-box;margin:0;padding:0;font-family:Inter,system-ui,sans-serif;}}
      body{{width:1000px;height:1000px;background:transparent;display:flex;align-items:center;justify-content:center;overflow:hidden;}}
      .stage{{position:relative;width:940px;height:940px;display:flex;align-items:center;justify-content:center;}}
      .pdf-card{{position:absolute;left:55px;top:155px;width:420px;height:600px;background:linear-gradient(155deg,{primary},#002b49);border-radius:26px;padding:34px;color:#fff;box-shadow:0 28px 60px rgba(0,0,0,0.42);transform:rotate(-8deg);border:4px solid rgba(255,255,255,0.25);display:flex;flex-direction:column;justify-content:space-between;}}
      .pdf-pill{{display:inline-block;background:{accent};color:#111;font-weight:900;font-size:16px;padding:8px 16px;border-radius:999px;width:fit-content;}}
      .pdf-title{{font-size:38px;font-weight:900;line-height:1.05;margin-top:18px;letter-spacing:-0.02em;}}
      .pdf-sub{{font-size:18px;opacity:0.88;margin-top:14px;line-height:1.4;}}
      .mini-compare{{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:20px;}}
      .mini-box{{background:#fff;border-radius:14px;padding:12px;color:#111;font-size:14px;font-weight:800;text-align:center;}}
      .phone{{position:relative;z-index:5;left:115px;width:430px;height:830px;background:#0f172a;border-radius:52px;padding:16px;box-shadow:0 36px 80px rgba(0,0,0,0.52);border:5px solid #475569;display:flex;flex-direction:column;}}
      .screen{{flex:1;background:#f8fafc;border-radius:38px;overflow:hidden;display:flex;flex-direction:column;}}
      .app-hdr{{background:{primary};color:#fff;padding:24px 20px 18px;}}
      .app-hdr small{{font-size:12px;font-weight:800;color:#ffe08a;letter-spacing:0.08em;text-transform:uppercase;}}
      .app-hdr h2{{font-size:21px;font-weight:900;margin-top:4px;}}
      .prog{{margin-top:10px;height:10px;background:rgba(255,255,255,0.2);border-radius:99px;overflow:hidden;}}
      .prog > div{{width:68%;height:100%;background:{cta};}}
      .app-body{{padding:16px;display:flex;flex-direction:column;gap:12px;flex:1;}}
      .cmp{{border-radius:16px;padding:12px;background:#fff;border:3px solid {ok_c};}}
      .cmp.bad{{border-color:{err_c};}}
      .tag{{display:inline-block;padding:5px 12px;border-radius:999px;color:#fff;font-size:12px;font-weight:900;margin-bottom:8px;}}
      .vis{{height:135px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:20px;}}
      .arrow-txt{{margin-top:8px;font-size:13px;font-weight:700;color:#1e293b;line-height:1.35;}}
      .app-nav{{background:#fff;border-top:1px solid #e2e8f0;padding:12px 18px;display:flex;justify-content:space-between;font-size:12px;font-weight:800;color:#64748b;}}
      .app-nav .active{{color:{primary};}}
      .float-badge{{position:absolute;right:40px;top:95px;z-index:10;background:{cta};color:#fff;padding:16px 24px;border-radius:20px;font-weight:900;font-size:22px;box-shadow:0 16px 35px rgba(0,0,0,0.3);border:3px solid #fff;text-align:center;transform:rotate(5deg);}}
      .float-bot{{position:absolute;left:45px;bottom:85px;z-index:10;background:#fff;color:#0f172a;padding:16px 22px;border-radius:20px;font-weight:900;font-size:18px;box-shadow:0 18px 36px rgba(0,0,0,0.32);border:3px solid {accent};}}
    </style></head><body>
      <div class="stage">
        <div class="pdf-card">
          <div>
            <span class="pdf-pill">GUIA PDF DIGITAL</span>
            <div class="pdf-title">+50 FICHAS VISUAIS</div>
            <div class="pdf-sub">Padrão Original vs. Alerta de Defeito com setas exatas e testes de 30s.</div>
            <div class="mini-compare">
              <div class="mini-box" style="border:3px solid {ok_c};color:{ok_c};">✓ ORIGINAL</div>
              <div class="mini-box" style="border:3px solid {err_c};color:{err_c};">⚠ DEFEITO</div>
            </div>
          </div>
          <div style="font-size:15px;font-weight:700;opacity:0.9;border-top:1px solid rgba(255,255,255,0.2);padding-top:14px;">Acesso Offline no Celular • 5 Módulos</div>
        </div>
        <div class="phone">
          <div class="screen">
            <div class="app-hdr">
              <small>WEB APP INTERATIVO</small>
              <h2>Fichas Visuais Pro</h2>
              <div class="prog"><div></div></div>
            </div>
            <div class="app-body">
              <div class="cmp">
                <span class="tag" style="background:{ok_c};">✓ PADRÃO ORIGINAL / OK</span>
                <div class="vis" style="background:#ecfdf5;color:#065f46;border:2px dashed {ok_c};">TEXTURA &amp; FIXAÇÃO ÍNTEGRA</div>
                <div class="arrow-txt">→ Pontos íntegros, limpos e sem sinais de intervenção.</div>
              </div>
              <div class="cmp bad">
                <span class="tag" style="background:{err_c};">⚠ ALERTA DE DEFEITO</span>
                <div class="vis" style="background:#fef2f2;color:#991b1b;border:2px dashed {err_c};">DESVIO OU MAQUIAGEM</div>
                <div class="arrow-txt">→ Falha crítica detectada para exigir desconto imediato.</div>
              </div>
              <div style="background:#fffbeb;border:2px solid {accent};border-radius:14px;padding:12px;font-size:13px;font-weight:800;color:#78350f;">⏱ Teste 30s + Calculadora de Desconto Integrada</div>
            </div>
            <div class="app-nav"><span class="active">Fichas</span><span>Checklist</span><span>Calculadora</span><span>Bônus</span></div>
          </div>
        </div>
        <div class="float-badge">WEB APP<br>+ GUIA PDF</div>
        <div class="float-bot">✓ 100 Imagens Comparativas</div>
      </div>
    </body></html>"""


def build_package_mockup_html(theme: dict, sales: dict) -> str:
    c = theme["colors"]
    primary = c["primary"]
    accent = c["accent"]
    cta = c["ctaGreen"]
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>
      *{{box-sizing:border-box;margin:0;padding:0;font-family:Inter,system-ui,sans-serif;}}
      body{{width:800px;height:800px;background:transparent;display:flex;align-items:center;justify-content:center;overflow:hidden;}}
      .wrap{{position:relative;width:760px;height:760px;display:flex;align-items:center;justify-content:center;}}
      .card-back{{position:absolute;width:240px;height:330px;border-radius:20px;background:#fff;border:3px solid {primary};padding:18px;box-shadow:0 16px 32px rgba(0,0,0,0.22);display:flex;flex-direction:column;justify-content:space-between;}}
      .b1{{left:45px;top:110px;transform:rotate(-14deg);background:#e6f5fd;}}
      .b2{{right:45px;top:115px;transform:rotate(14deg);background:#fef3c7;border-color:{accent};}}
      .b3{{left:60px;bottom:95px;transform:rotate(-9deg);background:#ecfdf5;border-color:{cta};}}
      .b4{{right:60px;bottom:95px;transform:rotate(9deg);background:#e6f5fd;}}
      .tag{{font-size:13px;font-weight:900;background:#111;color:#ffe08a;padding:5px 10px;border-radius:8px;width:fit-content;}}
      .bt{{font-size:20px;font-weight:900;color:#0f172a;line-height:1.2;}}
      .center-box{{position:relative;z-index:8;width:360px;height:520px;border-radius:30px;background:linear-gradient(160deg,{primary},{c['primaryDark']});color:#fff;padding:28px;border:5px solid #fff;box-shadow:0 28px 60px rgba(0,0,0,0.42);display:flex;flex-direction:column;justify-content:space-between;}}
      .pill{{background:{cta};color:#fff;padding:8px 16px;border-radius:999px;font-weight:900;font-size:14px;width:fit-content;}}
      .h1{{font-size:34px;font-weight:900;line-height:1.08;}}
      .rows{{display:flex;flex-direction:column;gap:10px;}}
      .row{{background:rgba(255,255,255,0.12);padding:10px 14px;border-radius:12px;font-weight:800;font-size:15px;}}
      .ribbon{{position:absolute;bottom:34px;z-index:12;background:{accent};color:#111;font-weight:900;font-size:20px;padding:12px 28px;border-radius:999px;box-shadow:0 14px 28px rgba(0,0,0,0.3);border:3px solid #fff;}}
    </style></head><body>
      <div class="wrap">
        <div class="card-back b1"><span class="tag">BÔNUS #1</span><div class="bt">Checklist Interativo 15 Min</div></div>
        <div class="card-back b2"><span class="tag">BÔNUS #2</span><div class="bt">Calculadora de Desconto</div></div>
        <div class="card-back b3"><span class="tag">BÔNUS #3 &amp; #4</span><div class="bt">Dossiê Oculto + Guia Chave</div></div>
        <div class="card-back b4"><span class="tag">BÔNUS #5 &amp; #6</span><div class="bt">Checklist Docs + Termo Editável</div></div>
        <div class="center-box">
          <div>
            <span class="pill">COMBO COMPLETO</span>
            <div class="h1" style="margin-top:16px;">+50 FICHAS VISUAIS</div>
          </div>
          <div class="rows">
            <div class="row">✓ Web App Mobile-First</div>
            <div class="row">✓ Guia PDF de Bolso</div>
            <div class="row">✓ 100 Imagens + Setas</div>
            <div class="row">✓ + 6 Bônus Exclusivos</div>
          </div>
          <div style="font-size:14px;font-weight:800;color:#ffe08a;">Acesso Imediato e Vitalício</div>
        </div>
        <div class="ribbon">2x MAIS CONTEÚDO COMPLETO</div>
      </div>
    </body></html>"""


def build_bonus_mockup_html(bonus: dict, theme: dict) -> str:
    c = theme["colors"]
    primary = c["primary"]
    accent = c["accent"]
    cta = c["ctaGreen"]
    num = bonus["number"]
    title = html.escape(bonus["title"])
    palette_accents = [primary, "#0f766e", "#b45309", "#1d4ed8", "#047857", "#7c2d12"]
    card_color = palette_accents[(num - 1) % len(palette_accents)]
    return f"""<!doctype html><html><head><meta charset="utf-8"><style>
      *{{box-sizing:border-box;margin:0;padding:0;font-family:Inter,system-ui,sans-serif;}}
      body{{width:700px;height:700px;background:transparent;display:flex;align-items:center;justify-content:center;}}
      .book{{position:relative;width:440px;height:560px;border-radius:28px;background:linear-gradient(155deg,{card_color},#0f172a);color:#fff;padding:34px;box-shadow:0 26px 52px rgba(0,0,0,0.34);border:4px solid #fff;display:flex;flex-direction:column;justify-content:space-between;transform:rotate(-3deg);}}
      .badge{{background:{accent};color:#111;font-weight:900;font-size:18px;padding:8px 18px;border-radius:12px;width:fit-content;}}
      .title{{font-size:32px;font-weight:900;line-height:1.15;margin-top:20px;}}
      .box{{background:rgba(255,255,255,0.12);border:2px solid rgba(255,255,255,0.22);border-radius:18px;padding:18px;font-size:17px;font-weight:700;line-height:1.4;}}
      .foot{{display:flex;align-items:center;justify-content:space-between;font-weight:900;font-size:16px;color:#ffe08a;}}
      .free{{background:{cta};color:#fff;padding:7px 14px;border-radius:999px;font-size:15px;}}
    </style></head><body>
      <div class="book">
        <div>
          <span class="badge">BÔNUS EXCLUSIVO #{num}</span>
          <div class="title">{title}</div>
        </div>
        <div class="box">Ferramenta digital prática incluída no Plano Completo para uso direto no celular.</div>
        <div class="foot"><span>ACESSO DIGITAL</span><span class="free">INCLUSO GRÁTIS</span></div>
      </div>
    </body></html>"""


def main():
    theme = load_json("theme.json")
    sales = load_json("sales-page.json")
    deliverable = load_json("deliverable.json")

    SALES_IMAGES_DIR.mkdir(parents=True, exist_ok=True)
    FICHAS_DIR.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as p:
        browser = launch_browser(p)
        try:
            page = browser.new_page(viewport={"width": 1000, "height": 1000}, device_scale_factor=1)

            # 1. Hero mockup
            page.set_content(build_hero_mockup_html(theme, sales))
            png = page.screenshot(omit_background=True)
            w, h, sz = save_webp_under_limit(png, SALES_IMAGES_DIR / "hero-mockup.webp", max_kb=115, keep_alpha=True)
            print(f"OK hero-mockup.webp ({w}x{h}) -> {sz/1024:.1f} KB")

            # 2. Package mockup
            page.set_viewport_size({"width": 800, "height": 800})
            page.set_content(build_package_mockup_html(theme, sales))
            png = page.screenshot(omit_background=True)
            w, h, sz = save_webp_under_limit(png, SALES_IMAGES_DIR / "package-mockup.webp", max_kb=115, keep_alpha=True)
            print(f"OK package-mockup.webp ({w}x{h}) -> {sz/1024:.1f} KB")

            # 3. 6 Bonus mockups
            page.set_viewport_size({"width": 700, "height": 700})
            for bonus in sales["bonusSection"]["items"]:
                num = bonus["number"]
                page.set_content(build_bonus_mockup_html(bonus, theme))
                png = page.screenshot(omit_background=True)
                w, h, sz = save_webp_under_limit(png, SALES_IMAGES_DIR / f"bonus-{num}.webp", max_kb=115, keep_alpha=True)
                print(f"OK bonus-{num}.webp ({w}x{h}) -> {sz/1024:.1f} KB")

            # 4. 10 OK/DEFEITO comparison illustrations
            page.set_viewport_size({"width": 800, "height": 520})
            for card in deliverable["cards"]:
                cid = card["id"]
                for is_ok, suffix in ((True, "ok"), (False, "defeito")):
                    svg = make_ficha_svg(cid, is_ok, theme)
                    page.set_content(f"<html><body style='margin:0;padding:0;'>{svg}</body></html>")
                    png = page.screenshot(omit_background=False)
                    out_file = FICHAS_DIR / f"{cid}_{suffix}.webp"
                    w, h, sz = save_webp_under_limit(png, out_file, max_kb=115, keep_alpha=False)
                    print(f"OK {out_file.name} ({w}x{h}) -> {sz/1024:.1f} KB")
        finally:
            browser.close()


if __name__ == "__main__":
    main()
