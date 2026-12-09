import salesPage from "@/config/sales-page.json";

const BonusSection = () => {
  const { bonusSection } = salesPage;
  const gridClass =
    bonusSection.items.length === 4
      ? "mx-auto grid max-w-4xl gap-6 sm:grid-cols-2"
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
        <h2
          className="text-center text-[28px] leading-[1.1] tracking-[-0.02em] sm:text-[42px] lg:text-[48px]"
          style={{ fontFamily: "var(--pv-font-heading)", fontWeight: 900 }}
        >
          {bonusSection.title}
        </h2>

        <p className="mt-4 text-center text-xl font-bold italic opacity-90 sm:text-2xl">
          {bonusSection.subtitle}
        </p>

        <div className="mb-10 mt-5 text-center">
          <span
            className="inline-block rounded-full px-7 py-2.5 text-sm font-black uppercase tracking-wide sm:text-base"
            style={{
              backgroundColor: "var(--pv-accent, #F4B544)",
              color: "var(--pv-accent-text, #152126)",
            }}
          >
            {bonusSection.badge}
          </span>
        </div>

        <div className={gridClass}>
          {bonusSection.items.map((bonus) => {
            const hasAnchorValue = bonus.value.trim().length > 0;
            return (
              <article
                key={bonus.number}
                className="flex flex-col overflow-hidden rounded-[14px] border-2 shadow-[0_10px_24px_rgba(21,33,38,0.08)] transition-transform duration-200 hover:scale-[1.01]"
                style={{
                  backgroundColor: "var(--pv-bonus-card-bg, #F6F7F3)",
                  borderColor: "var(--pv-mint-border, #A9C2B1)",
                }}
              >
                <div className="flex items-center justify-center bg-white/75 p-4">
                  <img
                    src={bonus.image}
                    alt={`Bônus #${bonus.number}: ${bonus.title}`}
                    width={700}
                    height={700}
                    loading="lazy"
                    decoding="async"
                    className="h-56 w-full object-contain sm:h-64"
                  />
                </div>

                <div className="flex flex-1 flex-col gap-3 p-5">
                  <div>
                    <span
                      className="inline-block rounded-md px-3 py-1 text-xs font-black uppercase tracking-wide"
                      style={{
                        backgroundColor: "var(--pv-bonus-tag-bg, #F4B544)",
                        color: "var(--pv-bonus-tag-text, #152126)",
                      }}
                    >
                      BÔNUS #{bonus.number}
                    </span>
                  </div>

                  <h3 className="text-lg font-black leading-tight text-[#152126] sm:text-xl">
                    {bonus.title}
                  </h3>

                  <p className="text-sm leading-relaxed text-[#4B5B53] sm:text-base">
                    {bonus.description}
                  </p>

                  <div className="mt-auto flex justify-center pt-3">
                    {hasAnchorValue ? (
                      <div
                        className="inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-sm font-bold text-white"
                        style={{ backgroundColor: "var(--pv-bonus-value-bg, #152126)" }}
                      >
                        <span className="opacity-80">Valor:</span>
                        <s className="opacity-65">{bonus.value}</s>
                        <span className="font-extrabold text-[#F4B544]">INCLUÍDO</span>
                      </div>
                    ) : (
                      <div
                        className="inline-flex items-center rounded-full px-5 py-2 text-xs font-black uppercase tracking-wide text-[#F4B544] sm:text-sm"
                        style={{ backgroundColor: "var(--pv-bonus-value-bg, #152126)" }}
                      >
                        INCLUÍDO NO COMPLETO
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default BonusSection;
