import salesPage from "@/config/sales-page.json";

const GuaranteeSection = () => {
  const { guarantee } = salesPage;
  const parts = guarantee.badgeDays.trim().split(/\s+/);
  const daysNumber = parts[0] || "30";
  const daysUnit = parts.slice(1).join(" ") || "DIAS";

  return (
    <section
      id="secao-10"
      className="w-full px-4 py-14 sm:py-20"
      style={{
        backgroundColor: "var(--pv-surface, #FFFFFF)",
        color: "var(--pv-text, #152126)",
        scrollMarginTop: "80px",
      }}
    >
      <div className="mx-auto" style={{ maxWidth: "var(--pv-container)" }}>
        <div className="mx-auto grid max-w-4xl items-center gap-8 sm:grid-cols-[240px_1fr] sm:gap-10">
          <div className="flex justify-center">
            <svg
              viewBox="0 0 220 220"
              className="h-52 w-52 drop-shadow-[0_12px_24px_rgba(244,181,68,0.3)]"
              role="img"
              aria-label={`Selo de garantia do material de ${guarantee.badgeDays}`}
            >
              <defs>
                <linearGradient id="goldGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#FDE68A" />
                  <stop offset="50%" stopColor="#F4B544" />
                  <stop offset="100%" stopColor="#B45309" />
                </linearGradient>
              </defs>
              <circle cx="110" cy="110" r="100" fill="url(#goldGrad)" />
              <circle cx="110" cy="110" r="88" fill="#152126" stroke="#FDE68A" strokeWidth="4" />
              <circle
                cx="110"
                cy="110"
                r="78"
                fill="none"
                stroke="#F4B544"
                strokeWidth="2"
                strokeDasharray="6 4"
              />
              <text
                x="110"
                y="68"
                textAnchor="middle"
                fill="#FDE68A"
                fontSize="13"
                fontWeight="900"
                letterSpacing="2"
              >
                GARANTIA
              </text>
              <text
                x="110"
                y="122"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="46"
                fontWeight="900"
              >
                {daysNumber}
              </text>
              <text
                x="110"
                y="148"
                textAnchor="middle"
                fill="#F4B544"
                fontSize="18"
                fontWeight="900"
                letterSpacing="2"
              >
                {daysUnit}
              </text>
              <text
                x="110"
                y="172"
                textAnchor="middle"
                fill="#E6EEE6"
                fontSize="10.5"
                fontWeight="800"
                letterSpacing="1.2"
              >
                DO MATERIAL
              </text>
            </svg>
          </div>

          <div>
            <h2
              className="mb-5 text-[28px] leading-[1.1] tracking-[-0.02em] sm:text-[38px] lg:text-[42px]"
              style={{ fontFamily: "var(--pv-font-heading)", fontWeight: 900 }}
            >
              {guarantee.title}
            </h2>

            <p className="mb-4 text-base leading-relaxed sm:text-lg">
              <strong>{guarantee.introBold}</strong> {guarantee.introText}
            </p>

            <ul className="mb-5 space-y-2.5">
              {guarantee.bullets.map((bullet) => (
                <li key={bullet} className="flex items-center gap-3 text-base sm:text-lg">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: "var(--pv-accent, #F4B544)" }}
                  />
                  <span>{bullet}</span>
                </li>
              ))}
            </ul>

            <p className="text-base font-medium leading-relaxed opacity-90 sm:text-lg">
              {guarantee.closing}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

export default GuaranteeSection;
