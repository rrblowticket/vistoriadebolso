import type { CardStatus, FichaCard, ModuleDef } from "@/types";

type ModuleNavProps = {
  modules: ModuleDef[];
  cards: FichaCard[];
  statuses: Record<string, CardStatus>;
  activeModule: string;
  primaryColor: string;
  onSelect: (moduleId: string) => void;
};

const ModuleNav = ({
  modules,
  cards,
  statuses,
  activeModule,
  primaryColor,
  onSelect,
}: ModuleNavProps) => {
  return (
    <div className="no-scrollbar flex gap-2 overflow-x-auto pb-1">
      <button
        type="button"
        onClick={() => onSelect("all")}
        className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition-colors ${
          activeModule === "all"
            ? "text-white shadow-sm"
            : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
        }`}
        style={activeModule === "all" ? { backgroundColor: primaryColor } : undefined}
      >
        Todos ({cards.length})
      </button>

      {modules.map((mod) => {
        const modCards = cards.filter((c) => c.moduleId === mod.id);
        const doneCount = modCards.filter(
          (c) => statuses[c.id] === "ok" || statuses[c.id] === "defect"
        ).length;
        const isActive = activeModule === mod.id;

        return (
          <button
            key={mod.id}
            type="button"
            onClick={() => onSelect(mod.id)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition-colors ${
              isActive
                ? "text-white shadow-sm"
                : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
            style={isActive ? { backgroundColor: primaryColor } : undefined}
          >
            {mod.shortName}{" "}
            <span className={isActive ? "text-amber-200" : "text-slate-400"}>
              {doneCount}/{modCards.length}
            </span>
          </button>
        );
      })}
    </div>
  );
};

export default ModuleNav;
