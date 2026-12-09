import { useState } from "react";
import { Calculator, Copy } from "lucide-react";
import type { CardStatus, FichaCard } from "@/types";

type SavingsCalculatorProps = {
  title: string;
  subtitle: string;
  negotiationTip: string;
  currencySymbol: string;
  cards: FichaCard[];
  statuses: Record<string, CardStatus>;
  askingPrice: number;
  primaryColor: string;
  statusDefectColor: string;
  onChangeAskingPrice: (value: number) => void;
  onChangeStatus: (cardId: string, next: CardStatus) => void;
};

const SavingsCalculator = ({
  title,
  subtitle,
  negotiationTip,
  currencySymbol,
  cards,
  statuses,
  askingPrice,
  primaryColor,
  statusDefectColor,
  onChangeAskingPrice,
  onChangeStatus,
}: SavingsCalculatorProps) => {
  const [copied, setCopied] = useState(false);

  const defectCards = cards.filter((c) => statuses[c.id] === "defect");
  const totalMin = defectCards.reduce((acc, c) => acc + c.estimatedDiscountMin, 0);
  const totalMax = defectCards.reduce((acc, c) => acc + c.estimatedDiscountMax, 0);
  const targetLow = Math.max(0, askingPrice - totalMax);
  const targetHigh = Math.max(0, askingPrice - totalMin);

  const fmt = (n: number) =>
    `${currencySymbol} ${n.toLocaleString("pt-BR", { minimumFractionDigits: 0 })}`;

  const copyNegotiationScript = async () => {
    const items = defectCards
      .map(
        (c) =>
          `• ${c.title}: reparo estimado entre ${fmt(c.estimatedDiscountMin)} e ${fmt(c.estimatedDiscountMax)}`
      )
      .join("\n");
    const msg =
      defectCards.length === 0
        ? "Nenhum defeito marcado para cálculo de desconto."
        : `Avaliei o item e identifiquei ${defectCards.length} ponto(s) que exigem correção:\n${items}\n\nCusto total estimado: ${fmt(totalMin)} a ${fmt(totalMax)}.\nCom base nisso, minha proposta justa à vista é ${fmt(targetHigh)} a ${fmt(targetLow)}.`;

    try {
      await navigator.clipboard.writeText(msg);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
            style={{ backgroundColor: primaryColor }}
          >
            <Calculator className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900">{title}</h2>
            <p className="text-xs font-medium text-slate-500">{subtitle}</p>
          </div>
        </div>

        <label className="mt-4 block">
          <span className="text-xs font-extrabold uppercase tracking-wide text-slate-600">
            Valor pedido pelo vendedor ({currencySymbol})
          </span>
          <input
            type="number"
            min={0}
            step={500}
            value={askingPrice}
            onChange={(e) => onChangeAskingPrice(Math.max(0, Number(e.target.value) || 0))}
            className="mt-1.5 w-full rounded-xl border-2 border-slate-200 bg-slate-50 px-3.5 py-2.5 text-lg font-black text-slate-900 focus:border-sky-600 focus:bg-white focus:outline-none"
          />
        </label>

        <div
          className="mt-4 rounded-2xl p-4 text-white"
          style={{ backgroundColor: primaryColor }}
        >
          <p className="text-xs font-bold uppercase tracking-wider text-amber-200">
            Abatimento técnico calculado ({defectCards.length} defeito(s))
          </p>
          <div className="mt-1 text-2xl font-black sm:text-3xl">
            {fmt(totalMin)} — {fmt(totalMax)}
          </div>
          <div className="mt-3 rounded-xl bg-white/10 p-3 text-sm">
            <span className="block text-xs font-bold uppercase text-white/80">
              Valor justo sugerido na contraproposta:
            </span>
            <strong className="mt-0.5 block text-xl font-black text-emerald-300">
              {fmt(targetLow)} até {fmt(targetHigh)}
            </strong>
          </div>
          <button
            type="button"
            onClick={copyNegotiationScript}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-500 px-4 py-2.5 text-xs font-black uppercase text-white hover:bg-emerald-600"
          >
            <Copy className="h-4 w-4" aria-hidden="true" />
            <span>{copied ? "Argumento Copiado!" : "Copiar Argumento de Negociação"}</span>
          </button>
        </div>

        <p className="mt-3 rounded-xl bg-amber-50 p-3 text-xs font-semibold leading-relaxed text-amber-900">
          💡 {negotiationTip}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <h3 className="text-sm font-black uppercase tracking-wide text-slate-800">
          Toque para incluir/remover defeitos na simulação:
        </h3>
        <div className="mt-3 space-y-2">
          {cards.map((card) => {
            const isDef = statuses[card.id] === "defect";
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onChangeStatus(card.id, isDef ? "pending" : "defect")}
                className="flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-colors"
                style={
                  isDef
                    ? { backgroundColor: "#FEF2F2", borderColor: statusDefectColor }
                    : { backgroundColor: "#F8FAFC", borderColor: "#E2E8F0" }
                }
              >
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-black text-slate-400">#{card.id}</span>
                  <p className="truncate text-sm font-bold text-slate-900">{card.title}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-black ${
                    isDef ? "bg-red-600 text-white" : "bg-white text-slate-600 border border-slate-200"
                  }`}
                >
                  {isDef ? `-${fmt(card.estimatedDiscountMin)}` : "Adicionar"}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default SavingsCalculator;
