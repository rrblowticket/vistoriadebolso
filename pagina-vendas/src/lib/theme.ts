import type { CSSProperties } from "react";
import themeConfig from "@/config/theme.json";

export function getThemeCssVars(): CSSProperties {
  const { colors, fonts, layout } = themeConfig;
  return {
    "--pv-top-bg": colors.topBarBg,
    "--pv-top-text": colors.topBarText,
    "--pv-primary": colors.primary,
    "--pv-primary-dark": colors.primaryDark,
    "--pv-primary-text": colors.primaryText,
    "--pv-accent": colors.accent,
    "--pv-accent-text": colors.accentText,
    "--pv-cta-green": colors.ctaGreen,
    "--pv-cta-green-shadow": colors.ctaGreenShadow,
    "--pv-cta-text": colors.ctaText,
    "--pv-ok": colors.statusOk,
    "--pv-defect": colors.statusDefect,
    "--pv-bg": colors.background,
    "--pv-surface": colors.surface,
    "--pv-text": colors.text,
    "--pv-text-muted": colors.textMuted,
    "--pv-hero-pill-bg": colors.heroPillBg,
    "--pv-hero-pill-text": colors.heroPillText,
    "--pv-hero-list": colors.heroListText,
    "--pv-bonus-card-bg": colors.bonusCardBg,
    "--pv-bonus-tag-bg": colors.bonusTagBg,
    "--pv-bonus-tag-text": colors.bonusTagText,
    "--pv-bonus-value-bg": colors.bonusValueBg,
    "--pv-mint": colors.mintBg,
    "--pv-mint-border": colors.mintBorder,
    "--pv-footer-bg": colors.footerBg,
    "--pv-footer-text": colors.footerText,
    "--pv-gold": colors.gold,
    "--pv-danger": colors.danger,
    "--pv-radius": `${layout.radiusPx}px`,
    "--pv-container": `${layout.containerMaxPx}px`,
    "--pv-font-heading": `"${fonts.heading}", "${fonts.body}", system-ui, sans-serif`,
    "--pv-font-body": `"${fonts.body}", system-ui, sans-serif`,
  } as CSSProperties;
}

export { themeConfig };
