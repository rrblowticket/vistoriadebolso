import salesPage from "@/config/sales-page.json";
import { trackCroEvent } from "@/lib/analytics";

const FAQSection = () => {
  const { faq } = salesPage;

  return (
    <section
      id="secao-11"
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
          {faq.title}
        </h2>

        <div className="mx-auto mt-10 max-w-3xl">
          {faq.items.map((item, idx) => (
            <details
              key={item.question}
              onToggle={(e) => {
                if (e.currentTarget.open) {
                  trackCroEvent("faq_open", { index: idx + 1 });
                }
              }}
              className="group border-b border-black/10 py-5"
            >
              <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between text-lg font-bold leading-snug sm:text-xl">
                <span>{item.question}</span>
                <span className="ml-4 text-3xl font-normal opacity-60 transition-transform duration-200 group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-3 text-base leading-relaxed opacity-90 sm:text-lg">
                {item.answer}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
};

export default FAQSection;
