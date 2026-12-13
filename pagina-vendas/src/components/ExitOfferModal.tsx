import { useEffect, useRef, useState } from "react";
import { ArrowRight, Clock, X } from "lucide-react";
import salesPage from "@/config/sales-page.json";
import { trackCroEvent } from "@/lib/analytics";
import { getOrStartExitDeadlineMs } from "@/lib/campaign";
import { CHECKOUT_LINKS, OFFER_PRICES, isExternalCheckoutUrl } from "@/lib/offer";

type ExitOfferModalProps = {
  open: boolean;
  blocked: boolean;
  onOpen: () => void;
  onClose: () => void;
  returnFocusTo?: HTMLElement | null;
};

const SESSION_KEY = "pv_exit_offer_shown_v2";

function hasShownInSession(): boolean {
  try {
    return window.sessionStorage.getItem(SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

export function markExitShownInSession(): void {
  try {
    window.sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    // Ignore storage errors
  }
}

function getNumericReais(formatted: string): number | null {
  const normalized = formatted.replace(/[^\d,]/g, "").replace(",", ".");
  const val = Number.parseFloat(normalized);
  return Number.isFinite(val) ? val : null;
}

const ExitOfferModal = ({
  open,
  blocked,
  onOpen,
  onClose,
  returnFocusTo,
}: ExitOfferModalProps) => {
  const { exitOfferModal } = salesPage;
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [pendingNotice, setPendingNotice] = useState(false);

  const openRef = useRef(open);
  const blockedRef = useRef(blocked);
  const engagedRef = useRef(false);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeBtnRef = useRef<HTMLButtonElement | null>(null);
  const previousActiveRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    openRef.current = open;
  }, [open]);

  useEffect(() => {
    blockedRef.current = blocked;
  }, [blocked]);

  // Engajamento mínimo antes do exit-intent no desktop, preservando a navegação nativa do navegador.
  useEffect(() => {
    const startTime = Date.now();
    const minStayTimer = window.setTimeout(() => {
      engagedRef.current = true;
    }, 12000);

    const onScroll = () => {
      const carousel = document.getElementById("demo-carousel");
      if (carousel) {
        const rect = carousel.getBoundingClientRect();
        if (rect.top < window.innerHeight * 0.5) {
          engagedRef.current = true;
        }
      } else if (window.scrollY > 360 || Date.now() - startTime >= 8000) {
        engagedRef.current = true;
      }
    };

    const handleMouseLeave = (event: MouseEvent) => {
      if (event.clientY > 0) return;
      if (!engagedRef.current) return;
      if (hasShownInSession() || blockedRef.current || openRef.current) return;
      markExitShownInSession();
      onOpen();
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    document.documentElement.addEventListener("mouseleave", handleMouseLeave);

    return () => {
      window.clearTimeout(minStayTimer);
      window.removeEventListener("scroll", onScroll);
      document.documentElement.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, [onOpen]);

  useEffect(() => {
    if (!open) {
      setPendingNotice(false);
      return;
    }

    markExitShownInSession();
    previousActiveRef.current =
      returnFocusTo ?? (document.activeElement as HTMLElement | null);

    const deadlineMs = getOrStartExitDeadlineMs();
    const syncCountdown = () => {
      const diff = Math.max(0, Math.floor((deadlineMs - Date.now()) / 1000));
      setSecondsLeft(diff);
    };
    syncCountdown();
    trackCroEvent("exit_view", { remainingSeconds: Math.max(0, Math.floor((deadlineMs - Date.now()) / 1000)) });

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtnRef.current?.focus();

    const timerId = window.setInterval(syncCountdown, 1000);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        trackCroEvent("modal_close", { modal: "exit", reason: "escape" });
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

  const expired = secondsLeft <= 0;
  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  const activeSlot = "exitComplete";
  const exitUrl = CHECKOUT_LINKS.exitComplete;
  const exitIsExternal = isExternalCheckoutUrl(exitUrl);
  const activePrice = OFFER_PRICES.exitComplete;

  const regularNum = getNumericReais(OFFER_PRICES.completeCurrent);
  const promoNum = getNumericReais(OFFER_PRICES.exitComplete);
  const savingsReais =
    regularNum !== null && promoNum !== null && regularNum > promoNum
      ? `R$ ${(regularNum - promoNum).toFixed(2).replace(".", ",")}`
      : null;

  const handleCloseAction = (reason: string) => {
    trackCroEvent("modal_close", { modal: "exit", reason });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exit-modal-title"
      data-testid="exit-offer-modal"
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
          data-testid="exit-modal-close"
          className="absolute right-2.5 top-2.5 flex h-11 w-11 items-center justify-center rounded-full text-slate-600 transition-colors hover:bg-slate-100 hover:text-[#152126]"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <p className="mx-auto inline-block rounded-full bg-[#B42318] px-4 py-1.5 text-xs font-black uppercase tracking-[0.08em] text-white">
          ⚠ Espera! Antes de sair daqui
        </p>

        <h2
          id="exit-modal-title"
          className="mt-2 text-2xl font-black leading-[1.12] tracking-[-0.02em] text-[#152126] sm:text-[26px]"
        >
          Você vai sair <span className="text-[#B42318]">sem os 4 bônus</span>{" "}
          por causa de <span className="underline decoration-[#F4B544] decoration-4 underline-offset-4">R$ 4,00</span>?
        </h2>

        <p className="mt-3 text-sm leading-relaxed text-[#4B5B53] sm:text-[15px]">
          Pensa bem: o carro usado que você quer pode esconder um prejuízo de{" "}
          <strong>milhares de reais</strong>. Por menos que um cafezinho a mais
          que o Básico, leve o manual <strong>e os 4 bônus</strong> que protegem
          você antes, durante e depois da compra.
        </p>

        <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#FEF2F2] px-4 py-1.5 text-xs font-extrabold text-[#B42318]">
          <Clock className="h-4 w-4" aria-hidden="true" />
          <span>
            {expired
              ? "🔥 Oferta especial do Plano Completo"
              : `${exitOfferModal.timerLabel} ${mins}:${secs}`}
          </span>
        </div>

        <div
          className="mt-5 rounded-2xl border-2 p-5 text-center sm:p-6"
          style={{
            borderColor: "var(--pv-primary, #146348)",
            backgroundColor: "var(--pv-mint, #E6EEE6)",
          }}
        >
          <p className="text-base font-bold text-[#B42318] line-through">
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

          <p className="mt-2.5 text-xs font-bold text-[#103F2E] sm:text-[13px]">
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
            href={exitIsExternal ? exitUrl : "#planos"}
            target={exitIsExternal ? "_blank" : undefined}
            rel={exitIsExternal ? "noopener noreferrer" : undefined}
            aria-disabled={!exitIsExternal ? "true" : undefined}
            onClick={(event) => {
              trackCroEvent("exit_accept", { configured: exitIsExternal, slot: activeSlot });
              if (!exitIsExternal) {
                event.preventDefault();
                setPendingNotice(true);
                console.info(
                  `[Carro Usado Sem Cilada] Pendência de produção: configure checkoutLinks.${activeSlot} em config/offer.json.`
                );
              }
            }}
            data-checkout-slot={activeSlot}
            data-testid="exit-accept-cta"
            className="pv-cta-btn mt-4 w-full animate-pulse text-[14px] shadow-[0_10px_24px_rgba(20,99,72,0.45)] sm:text-[16px]"
          >
            <span>
              SIM! QUERO TUDO POR {activePrice}
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 sm:h-5 sm:w-5" aria-hidden="true" />
          </a>
        </div>

        {pendingNotice && !exitIsExternal && (
          <p className="mt-3 rounded-lg bg-[#F6F7F3] px-3 py-2 text-xs font-semibold text-[#152126]">
            Checkout em configuração para abertura de vendas.
          </p>
        )}

        <button
          type="button"
          onClick={() => handleCloseAction("dismiss_button")}
          className="mt-4 inline-flex min-h-[44px] items-center justify-center px-3 text-[13px] font-bold text-[#152126] underline underline-offset-4 hover:text-[#146348]"
        >
          Não, prefiro sair e correr o risco sozinho.
        </button>
      </div>
    </div>
  );
};

export default ExitOfferModal;
