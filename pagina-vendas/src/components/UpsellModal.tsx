import { useEffect, useRef, useState } from "react";
import { ArrowRight, X } from "lucide-react";
import salesPage from "@/config/sales-page.json";
import { trackCroEvent } from "@/lib/analytics";
import { isCampaignExpired } from "@/lib/campaign";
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
  const [promoExpired, setPromoExpired] = useState(() => isCampaignExpired());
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
    setPromoExpired(isCampaignExpired());
    trackCroEvent("upsell_view", { promoActive: !isCampaignExpired() });

    const timerId = window.setInterval(() => {
      setPromoExpired(isCampaignExpired());
    }, 1000);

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
      window.clearInterval(timerId);
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
      (returnFocusTo ?? previousActiveRef.current)?.focus?.();
    };
  }, [open, onClose, returnFocusTo]);

  if (!open) return null;

  const targetSlot = promoExpired ? "upsellCompleteFallback" : "upsellComplete";
  const upsellUrl = promoExpired ? CHECKOUT_LINKS.complete : CHECKOUT_LINKS.upsellComplete;
  const upsellIsExternal = isExternalCheckoutUrl(upsellUrl);
  const activePrice = promoExpired ? OFFER_PRICES.completeCurrent : OFFER_PRICES.upsellComplete;

  const basicUrl = CHECKOUT_LINKS.basic;
  const basicIsExternal = isExternalCheckoutUrl(basicUrl);

  const regularNum = getNumericReais(OFFER_PRICES.completeCurrent);
  const promoNum = getNumericReais(OFFER_PRICES.upsellComplete);
  const savingsReais =
    !promoExpired && regularNum !== null && promoNum !== null && regularNum > promoNum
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

        <p className="px-10 text-xs font-black uppercase tracking-[0.08em] text-[#B42318]">
          {upsellModal.eyebrow}
        </p>

        <h2
          id="upsell-modal-title"
          className="mt-2 text-2xl font-black leading-[1.12] tracking-[-0.02em] text-[#152126] sm:text-[27px]"
        >
          {upsellModal.titlePrefix} {activePrice}.
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-[#4B5B53] sm:text-[15px]">
          {upsellModal.description}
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

          <div className="mt-2 text-4xl font-black leading-none text-[#152126] sm:text-[44px]">
            {activePrice}
          </div>

          {savingsReais && (
            <p className="mt-2 inline-block rounded-full bg-[#F4B544] px-3 py-1 text-xs font-black text-[#152126]">
              Economia de {savingsReais} sobre o Completo de {OFFER_PRICES.completeCurrent}
            </p>
          )}

          <p className="mt-2.5 text-[13px] font-bold text-[#103F2E] sm:text-sm">
            {promoExpired
              ? "Condição promocional encerrada • Plano Completo em PDF de 58 páginas."
              : upsellModal.sublabel}
          </p>

          <p className="mt-1 text-xs font-medium text-[#4B5B53]">
            {activePrice} {upsellModal.priceNote}
          </p>

          <a
            href={upsellIsExternal ? upsellUrl : "#planos"}
            target={upsellIsExternal ? "_blank" : undefined}
            rel={upsellIsExternal ? "noopener noreferrer" : undefined}
            aria-disabled={!upsellIsExternal ? "true" : undefined}
            onClick={(event) => {
              trackCroEvent("upsell_accept", {
                configured: upsellIsExternal,
                slot: promoExpired ? "complete" : "upsellComplete",
              });
              if (!upsellIsExternal) {
                event.preventDefault();
                setPendingSlotNotice(true);
                console.info(
                  `[Vistoria de Bolso] Pendência de produção: configure checkoutLinks.${promoExpired ? "complete" : "upsellComplete"} em config/offer.json.`
                );
              }
            }}
            data-checkout-slot={promoExpired ? "complete" : "upsellComplete"}
            data-slot-mode={targetSlot}
            data-testid="upsell-accept-cta"
            className="pv-cta-btn mt-4 w-full text-[13px] sm:text-[15px]"
          >
            <span>
              {upsellModal.acceptCtaPrefix} {activePrice}
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" aria-hidden="true" />
          </a>
        </div>

        <p className="mt-5 text-[13px] font-semibold text-[#4B5B53]">{upsellModal.declineIntro}</p>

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
                "[Vistoria de Bolso] Pendência de produção: configure checkoutLinks.basic em config/offer.json."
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
