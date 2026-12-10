import salesPage from "@/config/sales-page.json";

const BonusSection = () => {
  const { bonusSection } = salesPage;
  const gridClass =
    bonusSection.items.length === 4
      ? "mx-auto grid max-w-5xl gap-6 sm:grid-cols-2"
      : "mx-auto grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-3";

  return (
    <section
      id="secao-7"
      className="w-full px-4 py-14 sm:py-20"
      style={{
        backgroundColor: "var(--pv-surface, #FFFFFF)",
        color: "var(--pv-text, #152126)",
        scrollMarginTop: "80px",
      }}
    >
      <div className="mx-auto" style={{ maxWidth: "var(--pv-container)" }}>
        <div className="mb-4 text-center">
          <span
            className="inline-block rounded-full px-6 py-2 text-xs font-black uppercase tracking-[0.06em] sm:text-sm"
            style={{
              backgroundColor: "var(--pv-accent, #F4B544)",
              color: "var(--pv-accent-text, #152126)",
            }}
          >
            {bonusSection.eyebrow}
          </span>
        </div>

        <h2
          className="mx-auto max-w-4xl text-center text-[28px] leading-[1.1] tracking-[-0.02em] sm:text-[40px] lg:text-[46px]"
          style={{ fontFamily: "var(--pv-font-heading)", fontWeight: 900 }}
        >
          {bonusSection.title}
        </h2>

        <p className="mx-auto mb-10 mt-4 max-w-3xl text-center text-base font-medium leading-relaxed text-[#4B5B53] sm:text-lg">
          {bonusSection.subtitle}
        </p>

        <div className={gridClass}>
          {bonusSection.items.map((bonus) => (
            <article
              key={bonus.number}
              data-testid={`bonus-card-${bonus.number}`}
              className="flex flex-col overflow-hidden rounded-[16px] border-2 shadow-[0_10px_24px_rgba(21,33,38,0.08)] transition-transform duration-200 hover:scale-[1.01]"
              style={{
                backgroundColor: "var(--pv-bonus-card-bg, #F6F7F3)",
                borderColor: "var(--pv-mint-border, #A9C2B1)",
              }}
            >
              <div className="flex items-center justify-center bg-white p-4 sm:p-5">
                <div className="aspect-square w-full max-w-[280px] sm:max-w-[300px]">
                  <img
                    src={bonus.image}
                    alt={bonus.alt}
                    width={1024}
                    height={1024}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-contain"
                  />
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-2.5 p-5 sm:p-6">
                <div>
                  <span
                    className="inline-block rounded-md px-3 py-1 text-xs font-black uppercase tracking-wide"
                    style={{
                      backgroundColor: "var(--pv-bonus-tag-bg, #F4B544)",
                      color: "var(--pv-bonus-tag-text, #152126)",
                    }}
                  >
                    {bonus.label}
                  </span>
                </div>

                <h3 className="text-xl font-black leading-tight text-[#152126] sm:text-2xl">
                  {bonus.title}
                </h3>

                <p className="text-sm font-bold text-[#146348] sm:text-base">{bonus.subtitle}</p>

                <p className="text-sm leading-relaxed text-[#4B5B53] sm:text-base">
                  {bonus.description}
                </p>

                <div
                  className="mt-auto rounded-xl border px-3.5 py-2.5 text-xs font-bold leading-snug sm:text-sm"
                  style={{
                    backgroundColor: "var(--pv-mint, #E6EEE6)",
                    borderColor: "var(--pv-mint-border, #A9C2B1)",
                    color: "#103F2E",
                  }}
                >
                  {bonus.highlight}
                </div>
              </div>
            </article>
          ))}
        </div>

        <p
          className="mx-auto mt-8 max-w-3xl rounded-xl border px-5 py-3.5 text-center text-sm font-semibold leading-relaxed sm:text-base"
          style={{
            backgroundColor: "var(--pv-mint, #E6EEE6)",
            borderColor: "var(--pv-mint-border, #A9C2B1)",
            color: "#152126",
          }}
        >
          {bonusSection.footerNote}
        </p>
      </div>
    </section>
  );
};

export default BonusSection;
