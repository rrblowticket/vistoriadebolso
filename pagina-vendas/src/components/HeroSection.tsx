import { Check } from "lucide-react";
import salesPage from "@/config/sales-page.json";
import { trackCroEvent } from "@/lib/analytics";

const HeroSection = () => {
  const { hero } = salesPage;

  const scrollToPlans = () => {
    trackCroEvent("cta_planos", { source: "hero" });
    document.getElementById("planos")?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section
      id="secao-1"
      className="w-full px-4 pb-14 pt-10 sm:py-16 lg:py-20"
      style={{
        backgroundColor: "var(--pv-primary, #146348)",
        color: "var(--pv-primary-text, #FFFFFF)",
        scrollMarginTop: "80px",
      }}
    >
      <div className="mx-auto max-w-3xl text-center">
        <span
          className="mb-5 inline-block rounded-full px-5 py-2 text-xs font-extrabold sm:text-sm"
          style={{
            backgroundColor: "var(--pv-hero-pill-bg, #E6EEE6)",
            color: "var(--pv-hero-pill-text, #103F2E)",
          }}
        >
          {hero.badge}
        </span>

        <h1
          className="text-[28px] leading-[1.08] tracking-[-0.02em] text-white sm:text-[46px] lg:text-[54px]"
          style={{
            fontFamily: "var(--pv-font-heading)",
            fontWeight: 900,
          }}
        >
          {hero.headline}
        </h1>

        <p
          className="mx-auto mt-4 max-w-2xl text-[17px] font-medium leading-[1.45] sm:text-[21px] lg:text-[22px]"
          style={{ color: "rgba(255, 255, 255, 0.94)" }}
        >
          {hero.subheadline}
        </p>

        <div className="my-6 flex justify-center">
          <div className="mx-auto aspect-square w-full max-w-[340px] sm:max-w-[460px]">
            <img
              src={hero.mockupImage}
              alt={hero.mockupAlt}
              width={1000}
              height={1000}
              loading="eager"
              fetchPriority="high"
              decoding="sync"
              className="h-full w-full object-contain drop-shadow-[0_18px_28px_rgba(21,33,38,0.34)]"
            />
          </div>
        </div>

        <p
          className="mx-auto mt-2 max-w-2xl text-base leading-relaxed sm:text-lg"
          style={{ color: "rgba(255, 255, 255, 0.96)" }}
        >
          {hero.paragraph}
        </p>

        <div className="mt-7 flex justify-center">
          <ul className="inline-block space-y-2.5 text-left">
            {hero.checklist.map((item) => (
              <li
                key={item}
                className="flex items-start gap-3 text-base font-semibold sm:text-lg"
                style={{ color: "var(--pv-hero-list, #FFFFFF)" }}
              >
                <span
                  className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
                  style={{ backgroundColor: "var(--pv-accent, #F4B544)" }}
                >
                  <Check
                    className="h-3.5 w-3.5"
                    style={{ color: "var(--pv-accent-text, #152126)" }}
                    strokeWidth={3}
                    aria-hidden="true"
                  />
                </span>
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-8">
          <button
            type="button"
            onClick={scrollToPlans}
            data-testid="hero-cta"
            className="pv-cta-btn-accent w-full max-w-md sm:w-auto"
          >
            {hero.ctaText}
          </button>
        </div>

        <p className="mt-4 text-sm font-medium text-white/90 sm:text-base">{hero.ctaSubtext}</p>
      </div>
    </section>
  );
};

export default HeroSection;
