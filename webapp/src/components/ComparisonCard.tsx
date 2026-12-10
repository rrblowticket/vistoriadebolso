import { AlertTriangle, ArrowRight, Check, Clock, ZoomIn } from "lucide-react";
import type { CardStatus, FichaCard } from "@/types";

type ComparisonCardProps = {
  card: FichaCard;
  moduleName: string;
  status: CardStatus;
  note: string;
  currencySymbol: string;
  statusOkColor: string;
  statusDefectColor: string;
  primaryColor: string;
  onChangeStatus: (cardId: string, next: CardStatus) => void;
  onChangeNote: (cardId: string, note: string) => void;
  onZoomImage: (src: string, label: string) => void;
};

const ComparisonCard = ({
  card,
  moduleName,
  status,
  note,
  currencySymbol,
  statusOkColor,
  statusDefectColor,
  primaryColor,
  onChangeStatus,
  onChangeNote,
  onZoomImage,
}: ComparisonCardProps) => {
  const toggleStatus = (target: "ok" | "defect") => {
    onChangeStatus(card.id, status === target ? "pending" : target);
  };

  return (
    <article
      data-testid={`ficha-card-${card.id}`}
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_6px_20px_rgba(15,23,42,0.06)]"
    >
      <div
        className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-white"
        style={{ backgroundColor: primaryColor }}
      >
        <span className="text-[11px] font-black uppercase tracking-wider text-amber-200">
          {moduleName}
        </span>
        <div className="flex items-center gap-2">
          <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-extrabold">
            {card.severity}
          </span>
          <span className="rounded-full bg-slate-950/40 px-2.5 py-0.5 text-[11px] font-black">
            #{card.id}
          </span>
        </div>
      </div>

      <div className="space-y-3.5 p-4">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-lg font-black leading-snug text-slate-900">{card.title}</h2>
          {status !== "pending" && (
            <span
              className="shrink-0 rounded-full px-2.5 py-1 text-[11px] font-black uppercase text-white"
              style={{
                backgroundColor: status === "ok" ? statusOkColor : statusDefectColor,
              }}
            >
              {status === "ok" ? "OK" : "Defeito"}
            </span>
          )}
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {/* PADRÃO ORIGINAL / OK */}
          <div
            className="flex flex-col gap-2.5 rounded-xl p-3"
            style={{
              backgroundColor: "#ECFDF5",
              border: `2px solid ${statusOkColor}`,
            }}
          >
            <div className="flex items-center justify-between">
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-black uppercase text-white"
                style={{ backgroundColor: statusOkColor }}
              >
                <Check className="h-3.5 w-3.5" strokeWidth={3} aria-hidden="true" />
                ORIGINAL / OK
              </span>
              <span className="text-[11px] font-bold text-emerald-800">Toque para ampliar</span>
            </div>

            <button
              type="button"
              onClick={() => onZoomImage(card.imageOk, `Ficha #${card.id} — Original / OK`)}
              className="group relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-emerald-200 bg-slate-100"
            >
              <img
                src={card.imageOk}
                alt={`Padrão original de ${card.title}`}
                width={960}
                height={720}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-[1.02]"
              />
              <span className="absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-slate-900/75 text-white">
                <ZoomIn className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>

            <div
              className="flex items-start gap-2 rounded-lg bg-white p-2.5 shadow-sm"
              style={{ borderLeft: `4px solid ${statusOkColor}` }}
            >
              <span
                className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white"
                style={{ backgroundColor: statusOkColor }}
              >
                <ArrowRight className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
              </span>
              <p className="text-xs font-bold leading-snug text-slate-800">{card.arrowTextOk}</p>
            </div>
          </div>

          {/* ALERTA / DEFEITO */}
          <div
            className="flex flex-col gap-2.5 rounded-xl p-3"
            style={{
              backgroundColor: "#FEF2F2",
              border: `2px solid ${statusDefectColor}`,
            }}
          >
            <div className="flex items-center justify-between">
              <span
                className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-black uppercase text-white"
                style={{ backgroundColor: statusDefectColor }}
              >
                <AlertTriangle className="h-3.5 w-3.5" strokeWidth={2.5} aria-hidden="true" />
                ALERTA / DEFEITO
              </span>
              <span className="text-[11px] font-bold text-red-800">Toque para ampliar</span>
            </div>

            <button
              type="button"
              onClick={() => onZoomImage(card.imageDefect, `Ficha #${card.id} — Alerta / Defeito`)}
              className="group relative aspect-[4/3] w-full overflow-hidden rounded-lg border border-red-200 bg-slate-100"
            >
              <img
                src={card.imageDefect}
                alt={`Alerta de defeito de ${card.title}`}
                width={960}
                height={720}
                loading="lazy"
                decoding="async"
                className="h-full w-full object-contain transition-transform duration-200 group-hover:scale-[1.02]"
              />
              <span className="absolute bottom-2 right-2 flex h-7 w-7 items-center justify-center rounded-full bg-slate-900/75 text-white">
                <ZoomIn className="h-4 w-4" aria-hidden="true" />
              </span>
            </button>

            <div
              className="flex items-start gap-2 rounded-lg bg-white p-2.5 shadow-sm"
              style={{ borderLeft: `4px solid ${statusDefectColor}` }}
            >
              <span
                className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white"
                style={{ backgroundColor: statusDefectColor }}
              >
                <ArrowRight className="h-3 w-3" strokeWidth={3} aria-hidden="true" />
              </span>
              <p className="text-xs font-bold leading-snug text-slate-800">
                {card.arrowTextDefect}
              </p>
            </div>
          </div>
        </div>

        {/* TESTE 30 SEGUNDOS */}
        <div className="flex items-start gap-2.5 rounded-xl bg-slate-900 p-3 text-white">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
          <p className="text-xs leading-relaxed text-slate-100">
            <strong className="text-amber-400">Teste de 30s: </strong>
            {card.quickTest30s}
          </p>
        </div>

        {/* NOTA PESSOAL */}
        <input
          type="text"
          value={note}
          onChange={(e) => onChangeNote(card.id, e.target.value)}
          placeholder="Anotação rápida desta ficha (salva no aparelho)..."
          className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-800 placeholder:text-slate-400 focus:border-sky-500 focus:bg-white focus:outline-none"
        />

        {/* BOTÕES DE CHECKLIST */}
        <div className="grid grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={() => toggleStatus("ok")}
            data-testid={`mark-ok-${card.id}`}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-black uppercase transition-all"
            style={
              status === "ok"
                ? { backgroundColor: statusOkColor, color: "#FFFFFF" }
                : {
                    backgroundColor: "#ECFDF5",
                    color: "#065F46",
                    border: `1.5px solid ${statusOkColor}`,
                  }
            }
          >
            <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
            <span>{status === "ok" ? "Marcado OK" : "Está OK"}</span>
          </button>

          <button
            type="button"
            onClick={() => toggleStatus("defect")}
            data-testid={`mark-defect-${card.id}`}
            className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-black uppercase transition-all"
            style={
              status === "defect"
                ? { backgroundColor: statusDefectColor, color: "#FFFFFF" }
                : {
                    backgroundColor: "#FEF2F2",
                    color: "#991B1B",
                    border: `1.5px solid ${statusDefectColor}`,
                  }
            }
          >
            <AlertTriangle className="h-4 w-4" strokeWidth={2.5} aria-hidden="true" />
            <span>
              Defeito ({currencySymbol} {card.estimatedDiscountMin}+)
            </span>
          </button>
        </div>
      </div>
    </article>
  );
};

export default ComparisonCard;
