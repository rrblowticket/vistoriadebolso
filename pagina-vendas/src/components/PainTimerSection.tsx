import { useEffect, useState } from "react";
import salesPage from "@/config/sales-page.json";
import { trackCroEvent } from "@/lib/analytics";
import { getCampaignSecondsLeft } from "@/lib/campaign";

const CountdownDisplay = () => {
  const [secondsLeft, setSecondsLeft] = useState(() => getCampaignSecondsLeft());

  useEffect(() => {
    const tick = () => {
      setSecondsLeft(getCampaignSecondsLeft());
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
  const secs = String(secondsLeft % 60).padStart(2, "0");

  return (
    <div className="space-y-2">
      <div
        className="mx-auto inline-flex items-center justify-center gap-5 rounded-2xl px-8 py-4 text-white shadow-lg"
        style={{ backgroundColor: "var(--pv-primary-dark, #152126)" }}
        aria-live="off"
      >
        <div className="text-center">
          <div className="text-4xl font-black tabular-nums text-[#F4B544] sm:text-5xl">{mins}</div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-white/80">Minutos</div>
        </div>
        <div className="text-4xl font-black tabular-nums text-white/60 sm:text-5xl">:</div>
        <div className="text-center">
          <div className="text-4xl font-black tabular-nums text-[#F4B544] sm:text-5xl">{secs}</div>
          <div className="text-[11px] font-bold uppercase tracking-wider text-white/80">Segundos</div>
        </div>
      </div>

      {secondsLeft === 0 && (
        <p className="text-xs font-bold uppercase tracking-wide text-[#152126]">
          Condição promocional encerrada — consulte o valor regular nos planos abaixo.
        </p>
      )}
    </div>
  );
};

const PainTimerSection = () => {
  const { painTimer } = salesPage;

  const scrollToPlans = () => {
    trackCroEvent("cta_planos", { source: "pain_timer" });
    document.getElementById("planos")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      id="secao-4"
      className="w-full px-4 py-14 sm:py-20"
      style={{
        backgroundColor: "var(--pv-accent, #F4B544)",
        color: "var(--pv-accent-text, #152126)",
        scrollMarginTop: "80px",
      }}
    >
      <div className="mx-auto max-w-3xl space-y-5 text-center">
        <h2
          className="text-[28px] leading-[1.1] tracking-[-0.02em] text-[#152126] sm:text-[42px] lg:text-[46px]"
          style={{ fontFamily: "var(--pv-font-heading)", fontWeight: 900 }}
        >
          {painTimer.title}
        </h2>

        <p className="text-lg font-bold text-[#152126]/90 sm:text-xl lg:text-2xl">
          {painTimer.subtitle}
        </p>

        <CountdownDisplay />

        <div className="pt-3">
          <button
            type="button"
            onClick={scrollToPlans}
            className="pv-cta-btn w-full max-w-md sm:w-auto"
          >
            {painTimer.ctaText}
          </button>
        </div>
      </div>
    </section>
  );
};

export default PainTimerSection;
