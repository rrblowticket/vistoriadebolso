import { useEffect, useState } from "react";
import { ArrowRight, Sparkles, X } from "lucide-react";
import salesPage from "@/config/sales-page.json";
import { trackCroEvent } from "@/lib/analytics";
import { isExitPromoExpired } from "@/lib/campaign";

type ScrollOfferNudgeProps = {
  hiddenByModal: boolean;
  onOpenExitOffer?: (triggerEl: HTMLButtonElement | null) => void;
};

const EXIT_SEEN_SESSION_KEY = "pv_exit_offer_shown_v2";

function wasExitSeen(): boolean {
  try {
    return window.sessionStorage.getItem(EXIT_SEEN_SESSION_KEY) === "1";
  } catch {
    return false;
  }
}

const ScrollOfferNudge = ({ hiddenByModal, onOpenExitOffer }: ScrollOfferNudgeProps) => {
  const { scrollNudge } = salesPage;
  const [visible, setVisible] = useState(false);
  const [isEndZone, setIsEndZone] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (dismissed) return;

    let rafId = 0;

    const evaluatePosition = () => {
      const carousel = document.getElementById("demo-carousel");
      const offer = document.getElementById("planos");
      if (!carousel || !offer) return;

      const viewportH = window.innerHeight || document.documentElement.clientHeight;
      const carouselRect = carousel.getBoundingClientRect();
      const offerRect = offer.getBoundingClientRect();

      const pastCarousel = carouselRect.bottom < viewportH * 0.65 && window.scrollY > 240;
      const offerInView = offerRect.top < viewportH * 0.9 && offerRect.bottom > viewportH * 0.1;
      const pastOffer = offerRect.bottom <= viewportH * 0.1;

      setIsEndZone(pastOffer);
      setVisible(pastCarousel && !offerInView);
    };

    const scheduleEvaluation = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        evaluatePosition();
      });
    };

    const offerEl = document.getElementById("planos");
    const observer =
      offerEl && "IntersectionObserver" in window
        ? new IntersectionObserver(scheduleEvaluation, { threshold: [0, 0.1, 0.5] })
        : null;

    if (observer && offerEl) observer.observe(offerEl);

    evaluatePosition();
    window.addEventListener("scroll", scheduleEvaluation, { passive: true });
    window.addEventListener("resize", scheduleEvaluation, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      observer?.disconnect();
      window.removeEventListener("scroll", scheduleEvaluation);
      window.removeEventListener("resize", scheduleEvaluation);
    };
  }, [dismissed]);

  if (dismissed || hiddenByModal || !visible) return null;

  const canOfferVoluntaryPromo =
    isEndZone && Boolean(onOpenExitOffer) && !wasExitSeen() && !isExitPromoExpired();

  const scrollToOffer = () => {
    trackCroEvent("cta_planos", { source: "scroll_nudge" });
    document.getElementById("planos")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-0 z-40 px-3 pb-3 sm:px-5 sm:pb-4"
      role="region"
      aria-label="Atalho para os planos"
      data-testid="scroll-offer-nudge"
    >
      <div
        className="lp-nudge-enter pointer-events-auto relative mx-auto flex max-w-xl items-center justify-between gap-2 rounded-2xl border-2 px-3.5 py-2.5 pr-12 text-white shadow-[0_14px_34px_rgba(21,33,38,0.45)] sm:px-5 sm:py-3 sm:pr-14"
        style={{
          backgroundColor: "var(--pv-primary-dark, #152126)",
          borderColor: "var(--pv-accent, #F4B544)",
        }}
      >
        <div className="min-w-0 flex-1 text-left">
          <p className="text-[11px] font-black uppercase tracking-[0.06em] text-[#F4B544] sm:text-xs">
            {isEndZone ? scrollNudge.endTitle : scrollNudge.defaultTitle}
          </p>
          <p className="mt-0.5 text-xs font-semibold leading-snug text-white/95 sm:text-[13px]">
            {isEndZone ? scrollNudge.endSubtitle : scrollNudge.defaultSubtitle}
          </p>
          {canOfferVoluntaryPromo && (
            <button
              type="button"
              onClick={(e) => onOpenExitOffer?.(e.currentTarget)}
              data-testid="voluntary-exit-trigger"
              className="mt-1 inline-flex items-center gap-1 text-[11px] font-extrabold text-[#F4B544] underline underline-offset-2 hover:text-white"
            >
              <Sparkles className="h-3 w-3" aria-hidden="true" />
              <span>Ver condição especial do Completo</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={scrollToOffer}
          data-testid="nudge-cta"
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-black uppercase tracking-[0.02em] shadow-md transition-transform hover:-translate-y-0.5 sm:px-4 sm:py-3 sm:text-[13px]"
          style={{
            backgroundColor: "var(--pv-accent, #F4B544)",
            color: "var(--pv-accent-text, #152126)",
          }}
        >
          <span>{scrollNudge.ctaText}</span>
          <ArrowRight className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="Fechar aviso de oferta"
          data-testid="nudge-close"
          className="absolute right-1 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

export default ScrollOfferNudge;
