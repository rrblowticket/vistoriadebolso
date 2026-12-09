import offerConfig from "@/config/offer.json";

const CAMPAIGN_DEADLINE_KEY = "vb_campaign_deadline_v2";
const EXIT_DEADLINE_KEY = "vb_exit_deadline_v2";

let memoryCampaignDeadline: number | null = null;
let memoryExitDeadline: number | null = null;

type CampaignShape = {
  mode?: string;
  deadlineIso?: string;
  painDurationMinutes?: number;
  exitDurationSeconds?: number;
  enforceRealCheckoutExpiry?: boolean;
};

function getCampaignConfig(): CampaignShape {
  return ((offerConfig as { campaign?: CampaignShape }).campaign ?? {});
}

function readPersistedNumber(key: string): number | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? num : null;
  } catch {
    return null;
  }
}

function persistNumber(key: string, value: number): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // Ignore storage failures
  }
}

/**
 * Calcula o deadline absoluto da campanha comercial usando timestamp final.
 * Em modo de prévia (sem deadlineIso configurado), persiste o primeiro timestamp
 * em localStorage para que reload, scroll ou abas inativas não reiniciem o relógio.
 */
export function getCampaignDeadlineMs(): number {
  const cfg = getCampaignConfig();
  const iso = (cfg.deadlineIso ?? "").trim();
  if (iso) {
    const parsed = Date.parse(iso);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }

  if (memoryCampaignDeadline !== null) {
    return memoryCampaignDeadline;
  }

  const saved = readPersistedNumber(CAMPAIGN_DEADLINE_KEY);
  if (saved !== null) {
    memoryCampaignDeadline = saved;
    return saved;
  }

  const minutes =
    typeof cfg.painDurationMinutes === "number" && cfg.painDurationMinutes > 0
      ? cfg.painDurationMinutes
      : 15;
  const fresh = Date.now() + minutes * 60_000;
  memoryCampaignDeadline = fresh;
  persistNumber(CAMPAIGN_DEADLINE_KEY, fresh);
  return fresh;
}

export function getCampaignSecondsLeft(nowMs = Date.now()): number {
  const diff = getCampaignDeadlineMs() - nowMs;
  return Math.max(0, Math.floor(diff / 1000));
}

export function isCampaignExpired(nowMs = Date.now()): boolean {
  return getCampaignDeadlineMs() <= nowMs;
}

/**
 * Garante que a oferta de saída nunca ultrapasse o deadline principal da campanha
 * nem reinicie com novo contador ao fechar/reabrir ou recarregar a página.
 */
export function getOrStartExitDeadlineMs(): number {
  const campaignEnd = getCampaignDeadlineMs();

  if (memoryExitDeadline !== null) {
    return Math.min(campaignEnd, memoryExitDeadline);
  }

  const saved = readPersistedNumber(EXIT_DEADLINE_KEY);
  if (saved !== null) {
    const clamped = Math.min(campaignEnd, saved);
    memoryExitDeadline = clamped;
    return clamped;
  }

  const cfg = getCampaignConfig();
  const exitSec =
    typeof cfg.exitDurationSeconds === "number" && cfg.exitDurationSeconds > 0
      ? cfg.exitDurationSeconds
      : 300;
  const started = Math.min(campaignEnd, Date.now() + exitSec * 1000);
  memoryExitDeadline = started;
  persistNumber(EXIT_DEADLINE_KEY, started);
  return started;
}

export function getSavedExitDeadlineMs(): number | null {
  const saved = memoryExitDeadline ?? readPersistedNumber(EXIT_DEADLINE_KEY);
  if (saved === null) return null;
  return Math.min(getCampaignDeadlineMs(), saved);
}

export function isExitPromoExpired(nowMs = Date.now()): boolean {
  if (isCampaignExpired(nowMs)) return true;
  const saved = getSavedExitDeadlineMs();
  if (saved === null) return false;
  return saved <= nowMs;
}
