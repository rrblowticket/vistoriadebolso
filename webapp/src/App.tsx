import { useEffect, useMemo, useState } from "react";
import { Calculator, CheckSquare, Gift, Layers, Search, X } from "lucide-react";
import themeConfig from "@/config/theme.json";
import deliverableConfig from "@/config/deliverable.json";
import type { BonusDef, CardStatus, FichaCard, FilterStatus, InspectionState, TabKey } from "@/types";
import ModuleNav from "@/components/ModuleNav";
import ComparisonCard from "@/components/ComparisonCard";
import InteractiveChecklist from "@/components/InteractiveChecklist";
import SavingsCalculator from "@/components/SavingsCalculator";
import BonusHub from "@/components/BonusHub";

const STORAGE_KEY = deliverableConfig.storageKey || "lowticket_webapp_state_v1";

function getDefaultContract(): string {
  const withTpl = (deliverableConfig.bonuses as BonusDef[]).find((b) => b.editableTemplate);
  return withTpl?.editableTemplate ?? "";
}

function loadInitialState(): InspectionState {
  const fallback: InspectionState = {
    statuses: {},
    notes: {},
    askingPrice: deliverableConfig.calculator.askingPriceDefault || 45000,
    editedContract: getDefaultContract(),
  };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      statuses: parsed.statuses || {},
      notes: parsed.notes || {},
      askingPrice: typeof parsed.askingPrice === "number" ? parsed.askingPrice : fallback.askingPrice,
      editedContract: parsed.editedContract || fallback.editedContract,
    };
  } catch {
    return fallback;
  }
}

const App = () => {
  const [state, setState] = useState<InspectionState>(loadInitialState);
  const [activeTab, setActiveTab] = useState<TabKey>("fichas");
  const [activeModule, setActiveModule] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<FilterStatus>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [zoomedImage, setZoomedImage] = useState<{ src: string; label: string } | null>(null);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage failures
    }
  }, [state]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeTab]);

  useEffect(() => {
    if (!zoomedImage) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomedImage(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomedImage]);

  const cards = deliverableConfig.cards as FichaCard[];
  const modules = deliverableConfig.modules;
  const moduleNames = useMemo(
    () => Object.fromEntries(modules.map((m) => [m.id, m.name])),
    [modules]
  );

  const completedCount = cards.filter(
    (c) => state.statuses[c.id] === "ok" || state.statuses[c.id] === "defect"
  ).length;
  const defectCount = cards.filter((c) => state.statuses[c.id] === "defect").length;
  const progressPct = cards.length > 0 ? Math.round((completedCount / cards.length) * 100) : 0;

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return cards.filter((card) => {
      if (activeModule !== "all" && card.moduleId !== activeModule) return false;
      const st: CardStatus = state.statuses[card.id] ?? "pending";
      if (statusFilter !== "all" && st !== statusFilter) return false;
      if (!q) return true;
      return (
        card.title.toLowerCase().includes(q) ||
        card.arrowTextOk.toLowerCase().includes(q) ||
        card.arrowTextDefect.toLowerCase().includes(q) ||
        card.id.includes(q)
      );
    });
  }, [cards, activeModule, statusFilter, searchQuery, state.statuses]);

  const handleStatusChange = (cardId: string, next: CardStatus) => {
    setState((prev) => ({
      ...prev,
      statuses: { ...prev.statuses, [cardId]: next },
    }));
  };

  const handleNoteChange = (cardId: string, note: string) => {
    setState((prev) => ({
      ...prev,
      notes: { ...prev.notes, [cardId]: note },
    }));
  };

  const handleResetAll = () => {
    setState((prev) => ({
      ...prev,
      statuses: {},
      notes: {},
    }));
  };

  const primaryColor = themeConfig.colors.primary;
  const okColor = themeConfig.colors.statusOk;
  const defectColor = themeConfig.colors.statusDefect;

  return (
    <div className="min-h-screen bg-slate-100 pb-24">
      {/* HEADER FIXO */}
      <header
        className="sticky top-0 z-30 text-white shadow-md"
        style={{ backgroundColor: primaryColor }}
      >
        <div className="mx-auto max-w-3xl px-4 pb-3 pt-3.5">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-base font-black leading-tight sm:text-lg">
                {deliverableConfig.productTitle}
              </h1>
              <p className="text-[11px] font-medium text-white/80">
                {completedCount}/{cards.length} verificadas • {defectCount} defeito(s)
              </p>
            </div>
            <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-black text-amber-200">
              {progressPct}%
            </span>
          </div>

          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/20">
            <div
              className="h-full transition-all duration-300"
              style={{
                width: `${progressPct}%`,
                backgroundColor: themeConfig.colors.ctaGreen,
              }}
            />
          </div>
        </div>
      </header>

      {/* CONTEÚDO PRINCIPAL */}
      <main className="mx-auto max-w-3xl px-3.5 pt-4 sm:px-4">
        {activeTab === "fichas" && (
          <div className="space-y-3.5">
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar ficha por palavra-chave ou número..."
                className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-9 pr-3 text-sm font-medium text-slate-800 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
              />
            </div>

            <ModuleNav
              modules={modules}
              cards={cards}
              statuses={state.statuses}
              activeModule={activeModule}
              primaryColor={primaryColor}
              onSelect={setActiveModule}
            />

            <div className="flex gap-1.5">
              {(
                [
                  ["all", "Todas"],
                  ["pending", "Pendentes"],
                  ["ok", "OK"],
                  ["defect", "Defeito"],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={`rounded-lg px-2.5 py-1 text-[11px] font-extrabold ${
                    statusFilter === key
                      ? "bg-slate-900 text-white"
                      : "bg-white text-slate-600 border border-slate-200"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            {filteredCards.length === 0 ? (
              <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm font-semibold text-slate-500">
                Nenhuma ficha encontrada com esse filtro.
              </div>
            ) : (
              <div className="space-y-4">
                {filteredCards.map((card) => (
                  <ComparisonCard
                    key={card.id}
                    card={card}
                    moduleName={moduleNames[card.moduleId] ?? card.moduleId}
                    status={state.statuses[card.id] ?? "pending"}
                    note={state.notes[card.id] ?? ""}
                    currencySymbol={deliverableConfig.currencySymbol}
                    statusOkColor={okColor}
                    statusDefectColor={defectColor}
                    primaryColor={primaryColor}
                    onChangeStatus={handleStatusChange}
                    onChangeNote={handleNoteChange}
                    onZoomImage={(src, label) => setZoomedImage({ src, label })}
                  />
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "checklist" && (
          <InteractiveChecklist
            modules={modules}
            cards={cards}
            statuses={state.statuses}
            currencySymbol={deliverableConfig.currencySymbol}
            statusOkColor={okColor}
            statusDefectColor={defectColor}
            primaryColor={primaryColor}
            onChangeStatus={handleStatusChange}
            onResetAll={handleResetAll}
            onOpenCard={(moduleId) => {
              setActiveModule(moduleId);
              setActiveTab("fichas");
            }}
          />
        )}

        {activeTab === "calculadora" && (
          <SavingsCalculator
            title={deliverableConfig.calculator.title}
            subtitle={deliverableConfig.calculator.subtitle}
            negotiationTip={deliverableConfig.calculator.negotiationTip}
            currencySymbol={deliverableConfig.currencySymbol}
            cards={cards}
            statuses={state.statuses}
            askingPrice={state.askingPrice}
            primaryColor={primaryColor}
            statusDefectColor={defectColor}
            onChangeAskingPrice={(val) => setState((prev) => ({ ...prev, askingPrice: val }))}
            onChangeStatus={handleStatusChange}
          />
        )}

        {activeTab === "bonus" && (
          <BonusHub
            bonuses={deliverableConfig.bonuses as BonusDef[]}
            primaryColor={primaryColor}
            editedContract={state.editedContract ?? getDefaultContract()}
            onChangeContract={(val) => setState((prev) => ({ ...prev, editedContract: val }))}
            onResetContract={() =>
              setState((prev) => ({ ...prev, editedContract: getDefaultContract() }))
            }
          />
        )}
      </main>

      {/* NAVEGAÇÃO INFERIOR FIXA */}
      <nav
        aria-label="Navegação principal"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur-md"
      >
        <div className="mx-auto grid max-w-3xl grid-cols-4">
          {(
            [
              ["fichas", "Fichas", Layers, 0],
              ["checklist", "Checklist", CheckSquare, 0],
              ["calculadora", "Calculadora", Calculator, defectCount],
              ["bonus", "Bônus", Gift, 0],
            ] as const
          ).map(([tabKey, label, Icon, badgeCount]) => {
            const active = activeTab === tabKey;
            return (
              <button
                key={tabKey}
                type="button"
                data-testid={`tab-${tabKey}`}
                onClick={() => setActiveTab(tabKey)}
                className={`relative flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-extrabold transition-colors ${
                  active ? "" : "text-slate-500"
                }`}
                style={active ? { color: primaryColor } : undefined}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span>{label}</span>
                {badgeCount > 0 && (
                  <span className="absolute right-4 top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-black text-white">
                    {badgeCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* MODAL ZOOM DE IMAGEM */}
      {zoomedImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={zoomedImage.label}
          onClick={() => setZoomedImage(null)}
        >
          <div
            className="relative max-h-[90dvh] max-w-2xl overflow-hidden rounded-2xl bg-white p-2 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-2 pb-2">
              <span className="text-xs font-black uppercase text-slate-700">
                {zoomedImage.label}
              </span>
              <button
                type="button"
                onClick={() => setZoomedImage(null)}
                aria-label="Fechar zoom"
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <img
              src={zoomedImage.src}
              alt={zoomedImage.label}
              className="max-h-[78dvh] w-full rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default App;
