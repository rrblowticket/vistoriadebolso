import { Check } from "lucide-react";
import salesPage from "@/config/sales-page.json";

const PackageSection = () => {
  const { packageSection } = salesPage;

  return (
    <section
      id="secao-6"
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
          {packageSection.title}
        </h2>

        <div
          className="mx-auto mt-10 max-w-2xl space-y-6 overflow-hidden p-7 text-white shadow-[0_18px_40px_rgba(20,99,72,0.22)] sm:p-10"
          style={{
            backgroundColor: "var(--pv-primary, #146348)",
            borderRadius: "var(--pv-radius, 18px)",
          }}
        >
          <div className="text-center">
            <span
              className="inline-block rounded-full px-6 py-2 text-sm font-black uppercase tracking-wide sm:text-base"
              style={{
                backgroundColor: "var(--pv-accent, #F4B544)",
                color: "var(--pv-accent-text, #152126)",
              }}
            >
              {packageSection.badge}
            </span>
          </div>

          <h3
            className="text-center text-2xl leading-[1.12] tracking-[-0.02em] text-white sm:text-3xl"
            style={{ fontFamily: "var(--pv-font-heading)", fontWeight: 900 }}
          >
            {packageSection.cardTitle}
          </h3>

          <p className="text-center text-base text-white/95 sm:text-lg">
            {packageSection.cardSubtitle}
          </p>

          <div className="mx-auto aspect-square w-full max-w-[340px] sm:max-w-[380px]">
            <img
              src={packageSection.mockupImage}
              alt={packageSection.mockupAlt}
              width={900}
              height={900}
              loading="lazy"
              decoding="async"
              className="h-full w-full object-contain drop-shadow-[0_14px_24px_rgba(21,33,38,0.28)]"
            />
          </div>

          <ul className="divide-y divide-white/15">
            {packageSection.items.map((item) => (
              <li key={item} className="flex items-start gap-3 py-3.5 text-base sm:text-lg">
                <span
                  className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
                  style={{ backgroundColor: "var(--pv-accent, #F4B544)" }}
                >
                  <Check
                    className="h-3.5 w-3.5"
                    style={{ color: "var(--pv-accent-text, #152126)" }}
                    strokeWidth={3}
                    aria-hidden="true"
                  />
                </span>
                <span className="font-medium text-white">{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};

export default PackageSection;
