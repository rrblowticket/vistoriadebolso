import { useState } from "react";
import { Check, X } from "lucide-react";
import salesPage from "@/config/sales-page.json";
import { trackCroEvent } from "@/lib/analytics";
import {
  CHECKOUT_LINKS,
  OFFER_PRICES,
  bonusesIncludedByPlan,
  isExternalCheckoutUrl,
} from "@/lib/offer";

type PricingSectionProps = {
  onSelectBasic: (triggerEl: HTMLButtonElement | null) => void;
};

const PaymentBadges = () => (
  <div className="flex flex-wrap items-center justify-center gap-2 pt-3" aria-label="Formas de pagamento aceitas">
    <span className="rounded bg-white/95 px-2.5 py-1 text-[11px] font-black tracking-wide text-[#103F2E]">
      PIX
    </span>
    <span className="rounded bg-white/95 px-2.5 py-1 text-[11px] font-black tracking-wide text-[#152126]">
      CARTÃO
    </span>
    <span className="rounded bg-white/95 px-2.5 py-1 text-[11px] font-black tracking-wide text-[#4B5B53]">
      BOLETO
    </span>
  </div>
);

const PricingSection = ({ onSelectBasic }: PricingSectionProps) => {
  const { pricing } = salesPage;
  const [checkoutPendingNotice, setCheckoutPendingNotice] = useState(false);

  const completeUrl = CHECKOUT_LINKS.complete;
  const completeIsExternal = isExternalCheckoutUrl(completeUrl);

  const hasBasicOriginal = OFFER_PRICES.basicOriginal.trim().length > 0;
  const hasBasicInstallments = OFFER_PRICES.basicInstallments.trim().length > 0;
  const hasBasicSavings = OFFER_PRICES.basicSavings.trim().length > 0;

  const hasCompleteOriginal = OFFER_PRICES.completeOriginal.trim().length > 0;
  const hasCompleteInstallments = OFFER_PRICES.completeInstallments.trim().length > 0;
  const hasCompleteSavings = OFFER_PRICES.completeSavings.trim().length > 0;

  return (
    <section
      id="secao-9"
      className="w-full px-4 py-14 sm:py-20"
      style={{
        backgroundColor: "var(--pv-bg, #F6F7F3)",
        color: "var(--pv-text, #152126)",
        scrollMarginTop: "80px",
      }}
    >
      <div className="mx-auto" style={{ maxWidth: "var(--pv-container)" }}>
        <div id="planos" style={{ scrollMarginTop: "80px" }}>
          <div className="mb-10 space-y-4 text-center">
            {pricing.urgencyBadge.trim() && (
              <span
                className="inline-block rounded-full px-6 py-2.5 text-sm font-black uppercase tracking-wide sm:text-base"
                style={{
                  backgroundColor: "var(--pv-accent, #F4B544)",
                  color: "var(--pv-accent-text, #152126)",
                }}
              >
                {pricing.urgencyBadge}
              </span>
            )}

            <h2
              className="text-center text-[28px] leading-[1.1] tracking-[-0.02em] sm:text-[42px] lg:text-[48px]"
              style={{ fontFamily: "var(--pv-font-heading)", fontWeight: 900 }}
            >
              {pricing.title}
            </h2>

            <div
              className="mx-auto h-[3px] w-24 rounded-full"
              style={{ backgroundColor: "var(--pv-primary-dark, #152126)" }}
            />
          </div>

          <div className="mx-auto grid max-w-5xl items-stretch gap-6 md:grid-cols-2">
            {/* PLANO BÁSICO */}
            <article
              data-plan="basic"
              data-bonuses-included={String(bonusesIncludedByPlan.basic)}
              className="flex flex-col gap-5 overflow-hidden bg-white p-6 text-[#152126] sm:p-8"
              style={{
                borderRadius: "var(--pv-radius, 18px)",
                border: "2px solid #152126",
              }}
            >
              <h3
                className="text-center text-3xl sm:text-4xl"
                style={{ fontFamily: "var(--pv-font-heading)", fontWeight: 900 }}
              >
                {pricing.basic.name}
              </h3>

              <p className="text-base font-semibold leading-relaxed text-[#4B5B53]">
                {pricing.basic.subtitle}
              </p>

              <ul className="divide-y divide-black/10">
                {pricing.basic.items.map((item) => (
                  <li key={item} className="flex items-start gap-3 py-3 text-base sm:text-lg">
                    <span
                      className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full"
                      style={{ backgroundColor: "var(--pv-cta-green, #146348)" }}
                    >
                      <Check className="h-3.5 w-3.5 text-white" strokeWidth={3} aria-hidden="true" />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-auto space-y-2 pt-4 text-center">
                {hasBasicOriginal && (
                  <p className="text-sm font-bold line-through opacity-75 sm:text-base" style={{ color: "#B42318" }}>
                    de {OFFER_PRICES.basicOriginal} por:
                  </p>
                )}
                <p
                  className="text-5xl sm:text-6xl"
                  style={{
                    fontFamily: "var(--pv-font-heading)",
                    fontWeight: 900,
                    color: "var(--pv-cta-green, #146348)",
                  }}
                >
                  {OFFER_PRICES.basicCurrent}
                </p>
                {hasBasicInstallments && (
                  <p className="text-base opacity-80">{OFFER_PRICES.basicInstallments}</p>
                )}
                {hasBasicSavings && (
                  <p className="text-sm font-semibold sm:text-base">
                    Você economiza <strong>{OFFER_PRICES.basicSavings}</strong>
                  </p>
                )}
              </div>

              <p className="rounded-lg border border-slate-300 bg-[#F6F7F3] px-3 py-2 text-center text-xs font-bold text-[#152126]">
                {pricing.basic.exclusionNote}
              </p>

              <button
                type="button"
                onClick={(e) => {
                  trackCroEvent("select_basic");
                  onSelectBasic(e.currentTarget);
                }}
                data-testid="plan-basic-cta"
                className="pv-cta-btn w-full"
              >
                {pricing.basic.ctaText}
              </button>
            </article>

            {/* PLANO COMPLETO */}
            <article
              data-plan="complete"
              data-bonuses-included={String(bonusesIncludedByPlan.complete)}
              className="flex flex-col gap-5 overflow-hidden p-6 text-white shadow-[0_20px_44px_rgba(20,99,72,0.28)] sm:p-8"
              style={{
                backgroundColor: "var(--pv-primary, #146348)",
                borderRadius: "var(--pv-radius, 18px)",
                border: "2px solid #152126",
              }}
            >
              <div className="flex flex-wrap items-center justify-center gap-2">
                {pricing.complete.badgeTop.trim() && (
                  <span
                    className="rounded-full px-3.5 py-1 text-xs font-black uppercase"
                    style={{
                      backgroundColor: "var(--pv-accent, #F4B544)",
                      color: "var(--pv-accent-text, #152126)",
                    }}
                  >
                    {pricing.complete.badgeTop}
                  </span>
                )}
                {pricing.complete.urgencyBadge.trim() && (
                  <span
                    className="rounded-full px-3.5 py-1 text-xs font-black uppercase"
                    style={{
                      backgroundColor: "var(--pv-hero-pill-bg, #E6EEE6)",
                      color: "var(--pv-hero-pill-text, #103F2E)",
                    }}
                  >
                    {pricing.complete.urgencyBadge}
                  </span>
                )}
              </div>

              <h3
                className="text-center text-3xl text-white sm:text-4xl"
                style={{ fontFamily: "var(--pv-font-heading)", fontWeight: 900 }}
              >
                {pricing.complete.name}
              </h3>

              <p className="text-center text-sm font-medium leading-relaxed text-white/90 sm:text-base">
                {pricing.complete.subtitle}
              </p>

              <div className="mx-auto aspect-square w-full max-w-[260px] sm:max-w-[290px]">
                <img
                  src={pricing.complete.mockupImage}
                  alt={pricing.complete.mockupAlt}
                  width={900}
                  height={900}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-contain drop-shadow-[0_14px_24px_rgba(21,33,38,0.28)]"
                />
              </div>

              {pricing.complete.highlightPill.trim() && (
                <div
                  className="rounded-full py-2.5 text-center text-sm font-black uppercase sm:text-base"
                  style={{
                    backgroundColor: "rgba(244, 181, 68, 0.2)",
                    color: "#F4B544",
                  }}
                >
                  {pricing.complete.highlightPill}
                </div>
              )}

              <ul className="divide-y divide-white/15">
                {pricing.complete.items.map((item) => (
                  <li key={item} className="flex items-start gap-3 py-3 text-base sm:text-lg">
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
                    <span className="text-white">{item}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-auto space-y-2 pt-4 text-center">
                {hasCompleteOriginal && (
                  <p className="text-sm font-bold text-[#FFE08A] line-through sm:text-base">
                    de {OFFER_PRICES.completeOriginal} por:
                  </p>
                )}
                <p
                  className="text-5xl sm:text-6xl"
                  style={{
                    fontFamily: "var(--pv-font-heading)",
                    fontWeight: 900,
                    color: "var(--pv-accent, #F4B544)",
                  }}
                >
                  {OFFER_PRICES.completeCurrent}
                </p>
                {hasCompleteInstallments && (
                  <p className="text-base text-white/90">{OFFER_PRICES.completeInstallments}</p>
                )}
                {hasCompleteSavings && (
                  <p className="text-sm font-semibold text-white sm:text-base">
                    Você economiza <strong>{OFFER_PRICES.completeSavings}</strong>
                  </p>
                )}
              </div>

              <a
                href={completeIsExternal ? completeUrl : "#planos"}
                target={completeIsExternal ? "_blank" : undefined}
                rel={completeIsExternal ? "noopener noreferrer" : undefined}
                aria-disabled={!completeIsExternal ? "true" : undefined}
                onClick={(event) => {
                  trackCroEvent("select_complete", { configured: completeIsExternal });
                  if (!completeIsExternal) {
                    event.preventDefault();
                    setCheckoutPendingNotice(true);
                    console.info(
                      "[Carro Usado Sem Cilada] Pendência de produção: configure checkoutLinks.complete em config/offer.json."
                    );
                  }
                }}
                data-checkout-slot="complete"
                data-testid="plan-complete-cta"
                className={`pv-cta-btn-accent w-full ${!completeIsExternal ? "opacity-90" : ""}`}
              >
                {pricing.complete.ctaText}
              </a>

              <p className="text-center text-xs font-semibold text-white/90 sm:text-sm">
                {pricing.complete.supportText}
              </p>

              {checkoutPendingNotice && !completeIsExternal && (
                <p className="rounded-lg bg-black/30 px-3 py-2 text-center text-xs font-semibold text-white/95">
                  Checkout em configuração para abertura de vendas.
                </p>
              )}

              {completeIsExternal && <PaymentBadges />}
            </article>
          </div>

          {/* TABELA COMPARATIVA DOS PLANOS */}
          <div
            className="mx-auto mt-10 max-w-5xl overflow-hidden rounded-[18px] border-2 bg-white shadow-sm"
            style={{ borderColor: "#152126" }}
            data-testid="plan-comparison-table"
          >
            <div
              className="border-b px-4 py-3.5 text-center sm:px-6"
              style={{
                backgroundColor: "var(--pv-primary-dark, #152126)",
                borderColor: "#152126",
              }}
            >
              <h3 className="text-base font-black uppercase tracking-wide text-white sm:text-lg">
                {pricing.comparisonTitle}
              </h3>
            </div>

            <div className="w-full overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs sm:text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-[#F6F7F3] text-[#152126]">
                    <th scope="col" className="px-3 py-3 font-black sm:px-5 sm:py-3.5">
                      O que está incluído
                    </th>
                    <th scope="col" className="w-[26%] px-2 py-3 text-center font-black sm:px-4 sm:py-3.5">
                      Básico ({OFFER_PRICES.basicCurrent})
                    </th>
                    <th
                      scope="col"
                      className="w-[28%] px-2 py-3 text-center font-black text-white sm:px-4 sm:py-3.5"
                      style={{ backgroundColor: "var(--pv-primary, #146348)" }}
                    >
                      Completo ({OFFER_PRICES.completeCurrent})
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {pricing.comparisonRows.map((row) => (
                    <tr key={row.feature} className="bg-white">
                      <th scope="row" className="px-3 py-3 font-semibold text-[#152126] sm:px-5 sm:py-3.5">
                        {row.feature}
                      </th>
                      <td className="px-2 py-3 text-center sm:px-4 sm:py-3.5">
                        {row.exclusiveComplete ? (
                          <span className="inline-flex items-center justify-center gap-1 font-semibold text-slate-600">
                            <X className="h-3.5 w-3.5 shrink-0 text-[#B42318]" aria-hidden="true" />
                            <span>{row.basic}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center justify-center gap-1 font-bold text-[#103F2E]">
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#146348]" aria-hidden="true" />
                            <span>{row.basic}</span>
                          </span>
                        )}
                      </td>
                      <td
                        className="px-2 py-3 text-center sm:px-4 sm:py-3.5"
                        style={{ backgroundColor: "var(--pv-mint, #E6EEE6)" }}
                      >
                        <span className="inline-flex items-center justify-center gap-1 font-extrabold text-[#103F2E]">
                          <Check className="h-3.5 w-3.5 shrink-0 text-[#146348]" aria-hidden="true" />
                          <span>{row.complete}</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div
            className="mx-auto mt-10 flex max-w-3xl items-start gap-4 rounded-[14px] p-6"
            style={{
              backgroundColor: "var(--pv-mint, #E6EEE6)",
              border: "1px solid var(--pv-mint-border, #A9C2B1)",
            }}
          >
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-lg font-black text-white"
              style={{ backgroundColor: "var(--pv-cta-green, #146348)" }}
            >
              ✓
            </span>
            <div>
              <p className="text-base font-extrabold uppercase text-[#152126] sm:text-lg">
                {pricing.callout.title}
              </p>
              <p className="mt-1 text-base text-[#4B5B53] sm:text-lg">
                {pricing.callout.description}
              </p>
            </div>
          </div>

          <p className="mt-6 text-center text-sm font-semibold text-[#4B5B53] sm:text-base">
            🔒 {pricing.securityFooter}
          </p>
        </div>
      </div>
    </section>
  );
};

export default PricingSection;
