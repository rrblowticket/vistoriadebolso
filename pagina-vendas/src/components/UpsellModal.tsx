import { useEffect, useRef, useState } from "react";
import { ArrowRight, X } from "lucide-react";
import salesPage from "@/config/sales-page.json";
import { trackCroEvent } from "@/lib/analytics";
import { CHECKOUT_LINKS, OFFER_PRICES, isExternalCheckoutUrl } from "@/lib/offer";

type UpsellModalProps = {
  open: boolean;
  onClose: () => void;
  returnFocusTo?: HTMLElement | null;
};

function getNumericReais(formatted: string): number | null {
  const normalized = formatted.replace(/[^\d,]/g, "").replace(",", ".");
  const val = Number.parseFloat(normalized);
  return Number.isFinite(val) ? val : null;
}

const UpsellModal = ({ open, onClose, returnFocusTo }: UpsellModalProps) => {
  const { upsellModal } = salesPage;
  const [pendingSlotNotice, setPendingSlotNotice] = useState(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousActiveRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) {
      setPendingSlotNotice(false);
      return;
    }

    previousActiveRef.current =
      returnFocusTo ?? (document.activeElement as HTMLElement | null);
    trackCroEvent("upsell_view", { promoActive: true });

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        trackCroEvent("modal_close", { modal: "upsell", reason: "escape" });
        onClose();
        return;
      }

      if (event.key === "Tab" && dialogRef.current) {
        const focusables = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
        );
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      (returnFocusTo ?? previousActiveRef.current)?.focus?.();
    };
  }, [open, onClose, returnFocusTo]);

  if (!open) return null;

  const targetSlot = "upsellComplete";
  const upsellUrl = CHECKOUT_LINKS.upsellComplete;
  const upsellIsExternal = isExternalCheckoutUrl(upsellUrl);
  const activePrice = OFFER_PRICES.upsellComplete;

  const basicUrl = CHECKOUT_LINKS.basic;
  const basicIsExternal = isExternalCheckoutUrl(basicUrl);

  const regularNum = getNumericReais(OFFER_PRICES.completeCurrent);
  const promoNum = getNumericReais(OFFER_PRICES.upsellComplete);
  const savingsReais =
    regularNum !== null && promoNum !== null && regularNum > promoNum
      ? `R$ ${(regularNum - promoNum).toFixed(2).replace(".", ",")}`
      : null;

  const handleCloseAction = (reason: string) => {
    trackCroEvent("modal_close", { modal: "upsell", reason });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upsell-modal-title"
      data-testid="upsell-modal"
      onClick={() => handleCloseAction("backdrop")}
    >
      <div
        ref={dialogRef}
        className="lp-modal-enter relative max-h-[92dvh] w-full max-w-[440px] overflow-y-auto rounded-2xl bg-white p-6 text-center text-[#152126] shadow-2xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          ref={closeBtnRef}
          type="button"
          onClick={() => handleCloseAction("close_button")}
          aria-label="Fechar oferta especial"
          data-testid="upsell-modal-close"
          className="absolute right-2.5 top-2.5 flex h-11 w-11 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#152126]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <p className="mx-auto inline-block rounded-full bg-[#B42318] px-4 py-1.5 text-xs font-black uppercase tracking-[0.08em] text-white">
          ⚠ Espera! Não feche essa janela ainda
        </p>

        <h2
          id="upsell-modal-title"
          className="mt-2 text-2xl font-black leading-[1.12] tracking-[-0.02em] text-[#152126] sm:text-[27px]"
        >
          Por só <span className="text-[#B42318]">R$ 4,00 a mais</span>, leve{" "}
          <span className="underline decoration-[#F4B544] decoration-4 underline-offset-4">TUDO</span>.
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-[#4B5B53] sm:text-[15px]">
          Você estava prestes a levar só o manual. Por menos que um cafezinho a
          mais, desbloqueie os <strong>4 bônus</strong> que protegem você{" "}
          <strong>antes, durante e depois</strong> da compra do carro.
        </p>

        <div
          className="mt-5 rounded-2xl border-2 p-5 text-center sm:p-6"
          style={{
            borderColor: "var(--pv-primary, #146348)",
            backgroundColor: "var(--pv-mint, #E6EEE6)",
          }}
        >
          <p className="text-[11px] font-black uppercase tracking-[0.08em] text-[#103F2E] sm:text-xs">
            {upsellModal.badge}
          </p>

          <p className="mt-2 text-base font-bold text-[#B42318] line-through">
            de {OFFER_PRICES.completeOriginal || OFFER_PRICES.completeCurrent}
          </p>
          <div className="mt-1 text-5xl font-black leading-none text-[#152126] sm:text-[56px]">
            {activePrice}
          </div>

          {savingsReais && (
            <p className="mt-2 inline-block rounded-full bg-[#F4B544] px-3 py-1 text-xs font-black text-[#152126]">
              🔥 Você economiza R$ 26,00 levando agora
            </p>
          )}

          <p className="mt-2.5 text-[13px] font-bold text-[#103F2E] sm:text-sm">
            Manual + 4 bônus em PDF único de 58 páginas
          </p>

          <p className="mt-1 text-xs font-medium text-[#4B5B53]">
            🔒 Pagamento seguro • Garantia de 30 dias • Acesso imediato
          </p>

          <ul className="mx-auto mt-4 max-w-[320px] space-y-1.5 text-left text-[13px] font-bold text-[#103F2E] sm:text-sm">
            <li>✅ Antes de Escolher o Modelo</li>
            <li>✅ Não Seja Enrolado na Oficina</li>
            <li>✅ Comprei e Deu Problema</li>
            <li>✅ Seguro sem Surpresa</li>
          </ul>

          <a
            href={upsellIsExternal ? upsellUrl : "#planos"}
            target={upsellIsExternal ? "_blank" : undefined}
            rel={upsellIsExternal ? "noopener noreferrer" : undefined}
            aria-disabled={!upsellIsExternal ? "true" : undefined}
            onClick={(event) => {
              trackCroEvent("upsell_accept", {
                configured: upsellIsExternal,
                slot: "upsellComplete",
              });
              if (!upsellIsExternal) {
                event.preventDefault();
                setPendingSlotNotice(true);
                console.info(
                  "[Carro Usado Sem Cilada] Pendência de produção: configure checkoutLinks.upsellComplete em config/offer.json."
                );
              }
            }}
            data-checkout-slot="upsellComplete"
            data-slot-mode={targetSlot}
            data-testid="upsell-accept-cta"
            className="pv-cta-btn mt-4 w-full animate-pulse text-[14px] shadow-[0_10px_24px_rgba(20,99,72,0.45)] sm:text-[16px]"
          >
            <span>
              SIM! QUERO TUDO POR {activePrice}
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" aria-hidden="true" />
          </a>
        </div>

        <p className="mt-5 text-[13px] font-semibold text-[#4B5B53]">
          Não, prefiro ficar sem os bônus e correr o risco sozinho.
        </p>

        <a
          href={basicIsExternal ? basicUrl : "#planos"}
          target={basicIsExternal ? "_blank" : undefined}
          rel={basicIsExternal ? "noopener noreferrer" : undefined}
          aria-disabled={!basicIsExternal ? "true" : undefined}
          onClick={(event) => {
            trackCroEvent("upsell_decline", { configured: basicIsExternal });
            if (!basicIsExternal) {
              event.preventDefault();
              setPendingSlotNotice(true);
              console.info(
                "[Carro Usado Sem Cilada] Pendência de produção: configure checkoutLinks.basic em config/offer.json."
              );
            }
          }}
          data-checkout-slot="basic"
          data-testid="upsell-decline-basic-cta"
          className="mt-2.5 flex min-h-[48px] w-full items-center justify-center rounded-xl border-2 border-[#152126] bg-white px-4 py-3 text-center text-xs font-black uppercase tracking-[0.03em] text-[#152126] transition-colors hover:bg-slate-100 sm:text-[13px]"
        >
          {upsellModal.declineCtaPrefix} {OFFER_PRICES.basicCurrent}
        </a>

        {pendingSlotNotice && (!upsellIsExternal || !basicIsExternal) && (
          <p className="mt-3 rounded-lg bg-[#F6F7F3] px-3 py-2 text-xs font-semibold text-[#152126]">
            Checkout em configuração para abertura de vendas.
          </p>
        )}
      </div>
    </div>
  );
};

export default UpsellModal;

