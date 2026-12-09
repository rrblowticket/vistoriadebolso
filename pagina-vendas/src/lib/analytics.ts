export type CroEventName =
  | "cta_planos"
  | "select_basic"
  | "select_complete"
  | "upsell_view"
  | "upsell_accept"
  | "upsell_decline"
  | "exit_view"
  | "exit_accept"
  | "modal_close"
  | "carousel_zoom"
  | "faq_open";

export type CroEventRecord = {
  event: CroEventName;
  timestamp: number;
  meta?: Record<string, string | number | boolean>;
};

declare global {
  interface Window {
    __vbCroEvents?: CroEventRecord[];
  }
}

/**
 * Contrato interno de leitura CRO (sem pixels ou analytics externos enquanto não configurados).
 * Nunca envia dados pessoais, conteúdo de formulário ou identificadores de veículo.
 */
export function trackCroEvent(
  event: CroEventName,
  meta?: Record<string, string | number | boolean>
): void {
  if (typeof window === "undefined") return;

  const entry: CroEventRecord = {
    event,
    timestamp: Date.now(),
    ...(meta ? { meta } : {}),
  };

  if (!Array.isArray(window.__vbCroEvents)) {
    window.__vbCroEvents = [];
  }
  window.__vbCroEvents.push(entry);

  try {
    window.dispatchEvent(new CustomEvent("vb:cro", { detail: entry }));
  } catch {
    // Ignore CustomEvent failures in restricted runtimes
  }
}
