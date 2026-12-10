import { useState } from "react";
import { ChevronDown, Copy, Gift, RotateCcw } from "lucide-react";
import type { BonusDef } from "@/types";

type BonusHubProps = {
  bonuses: BonusDef[];
  primaryColor: string;
  editedContract: string;
  onChangeContract: (val: string) => void;
  onResetContract: () => void;
};

const BonusHub = ({
  bonuses,
  primaryColor,
  editedContract,
  onChangeContract,
  onResetContract,
}: BonusHubProps) => {
  const [openBonus, setOpenBonus] = useState<number>(bonuses[0]?.number ?? 1);
  const [copiedContract, setCopiedContract] = useState(false);

  const copyContract = async () => {
    try {
      await navigator.clipboard.writeText(editedContract);
      setCopiedContract(true);
      setTimeout(() => setCopiedContract(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="space-y-3">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white"
            style={{ backgroundColor: primaryColor }}
          >
            <Gift className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-lg font-black text-slate-900">
              {bonuses.length} Bônus do Plano Completo
            </h2>
            <p className="text-xs font-medium text-slate-500">
              Toque em qualquer guia abaixo para consultar os pontos principais.
            </p>
          </div>
        </div>
      </div>

      {bonuses.map((bonus) => {
        const isOpen = openBonus === bonus.number;
        return (
          <div
            key={bonus.number}
            className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
          >
            <button
              type="button"
              onClick={() => setOpenBonus(isOpen ? 0 : bonus.number)}
              className="flex w-full items-center justify-between gap-3 p-4 text-left"
            >
              <div>
                <span
                  className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-black uppercase text-white"
                  style={{ backgroundColor: primaryColor }}
                >
                  {bonus.badge}
                </span>
                <h3 className="mt-1.5 text-base font-black text-slate-900">{bonus.title}</h3>
                <p className="mt-0.5 text-xs text-slate-600">{bonus.summary}</p>
              </div>
              <ChevronDown
                className={`h-5 w-5 shrink-0 text-slate-400 transition-transform ${
                  isOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {isOpen && (
              <div className="border-t border-slate-100 bg-slate-50 p-4">
                {bonus.content && (
                  <ul className="space-y-2">
                    {bonus.content.map((line) => (
                      <li
                        key={line}
                        className="rounded-xl border border-slate-200 bg-white p-3 text-xs font-semibold leading-relaxed text-slate-800"
                      >
                        {line}
                      </li>
                    ))}
                  </ul>
                )}

                {bonus.editableTemplate && (
                  <div className="space-y-2.5">
                    <textarea
                      rows={11}
                      value={editedContract}
                      onChange={(e) => onChangeContract(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 bg-white p-3 font-mono text-xs leading-relaxed text-slate-800 focus:border-sky-600 focus:outline-none"
                    />
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={copyContract}
                        className="flex flex-1 items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-black uppercase text-white"
                        style={{ backgroundColor: primaryColor }}
                      >
                        <Copy className="h-4 w-4" aria-hidden="true" />
                        <span>{copiedContract ? "Texto Copiado!" : "Copiar Modelo"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={onResetContract}
                        className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-xs font-bold text-slate-700"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Restaurar</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};

export default BonusHub;
