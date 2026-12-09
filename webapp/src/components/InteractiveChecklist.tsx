import { useState } from "react";
import { AlertTriangle, Check, Copy, RotateCcw } from "lucide-react";
import type { CardStatus, FichaCard, ModuleDef } from "@/types";

type InteractiveChecklistProps = {
  modules: ModuleDef[];
  cards: FichaCard[];
  statuses: Record<string, CardStatus>;
  currencySymbol: string;
  statusOkColor: string;
  statusDefectColor: string;
  primaryColor: string;
  onChangeStatus: (cardId: string, next: CardStatus) => void;
  onResetAll: () => void;
  onOpenCard: (moduleId: string) => void;
};

const InteractiveChecklist = ({
  modules,
  cards,
  statuses,
  currencySymbol,
  statusOkColor,
  statusDefectColor,
  primaryColor,
  onChangeStatus,
  onResetAll,
  onOpenCard,
}: InteractiveChecklistProps) => {
  const [confirmReset, setConfirmReset] = useState(false);
  const [copied, setCopied] = useState(false);

  const okCount = cards.filter((c) => statuses[c.id] === "ok").length;
  const defectCards = cards.filter((c) => statuses[c.id] === "defect");
  const pendingCount = cards.length - okCount - defectCards.length;

  const copySummary = async () => {
    const lines = [
      `RELATÓRIO DE INSPEÇÃO`,
      `• OK: ${okCount} | Defeitos: ${defectCards.length} | Pendentes: ${pendingCount}`,
      "",
    ];
    if (defectCards.length > 0) {
      lines.push("PONTOS COM ALERTA / DEFEITO:");
      defectCards.forEach((c) => {
        lines.push(
          `- #${c.id} ${c.title} (Abatimento est.: ${currencySymbol} ${c.estimatedDiscountMin} a ${c.estimatedDiscountMax})`
        );
      });
    } else {
      lines.push("Nenhum defeito marcado até o momento.");
    }
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-black text-slate-900">Checklist Rápido de 15 Minutos</h2>
            <p className="text-xs font-medium text-slate-500">
              Toque em OK ou Defeito enquanto avalia. Tudo fica salvo automaticamente no aparelho.
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={copySummary}
              className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-extrabold text-white"
              style={{ backgroundColor: primaryColor }}
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copied ? "Copiado!" : "Copiar Relatório"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (confirmReset) {
                  onResetAll();
                  setConfirmReset(false);
                } else {
                  setConfirmReset(true);
                  setTimeout(() => setConfirmReset(false), 4000);
                }
              }}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-extrabold text-slate-700 hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{confirmReset ? "Confirmar Zerar?" : "Zerar"}</span>
            </button>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl bg-emerald-50 p-2.5">
            <strong className="block text-xl font-black text-emerald-700">{okCount}</strong>
            <span className="text-[11px] font-bold uppercase text-emerald-800">OK</span>
          </div>
          <div className="rounded-xl bg-red-50 p-2.5">
            <strong className="block text-xl font-black text-red-700">{defectCards.length}</strong>
            <span className="text-[11px] font-bold uppercase text-red-800">Defeitos</span>
          </div>
          <div className="rounded-xl bg-slate-100 p-2.5">
            <strong className="block text-xl font-black text-slate-700">{pendingCount}</strong>
            <span className="text-[11px] font-bold uppercase text-slate-600">Faltam</span>
          </div>
        </div>
      </div>

      {modules.map((mod) => {
        const modCards = cards.filter((c) => c.moduleId === mod.id);
        return (
          <section
            key={mod.id}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <div
              className="px-4 py-2.5 text-xs font-black uppercase tracking-wider text-white"
              style={{ backgroundColor: primaryColor }}
            >
              {mod.name}
            </div>
            <ul className="divide-y divide-slate-100">
              {modCards.map((card) => {
                const st = statuses[card.id] ?? "pending";
                return (
                  <li key={card.id} className="flex items-center justify-between gap-3 px-4 py-3">
                    <button
                      type="button"
                      onClick={() => onOpenCard(mod.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <span className="text-[11px] font-black text-slate-400">#{card.id}</span>
                      <p className="truncate text-sm font-bold text-slate-900">{card.title}</p>
                    </button>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onChangeStatus(card.id, st === "ok" ? "pending" : "ok")}
                        aria-label={`Marcar ficha ${card.id} como OK`}
                        className="flex h-9 w-11 items-center justify-center rounded-lg border text-xs font-black"
                        style={
                          st === "ok"
                            ? { backgroundColor: statusOkColor, color: "#fff", borderColor: statusOkColor }
                            : { backgroundColor: "#fff", color: "#065F46", borderColor: "#CBD5E1" }
                        }
                      >
                        <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onChangeStatus(card.id, st === "defect" ? "pending" : "defect")
                        }
                        aria-label={`Marcar ficha ${card.id} com defeito`}
                        className="flex h-9 w-11 items-center justify-center rounded-lg border text-xs font-black"
                        style={
                          st === "defect"
                            ? {
                                backgroundColor: statusDefectColor,
                                color: "#fff",
                                borderColor: statusDefectColor,
                              }
                            : { backgroundColor: "#fff", color: "#991B1B", borderColor: "#CBD5E1" }
                        }
                      >
                        <AlertTriangle className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </div>
  );
};

export default InteractiveChecklist;
