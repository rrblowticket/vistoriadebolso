export type CardStatus = "pending" | "ok" | "defect";

export type FilterStatus = "all" | CardStatus;

export type TabKey = "fichas" | "checklist" | "calculadora" | "bonus";

export type ModuleDef = {
  id: string;
  name: string;
  shortName: string;
  description: string;
};

export type FichaCard = {
  id: string;
  moduleId: string;
  slug: string;
  title: string;
  imageOk: string;
  imageDefect: string;
  arrowTextOk: string;
  arrowTextDefect: string;
  quickTest30s: string;
  severity: string;
  estimatedDiscountMin: number;
  estimatedDiscountMax: number;
  featuredForCarousel?: boolean;
};

export type BonusDef = {
  number: number;
  title: string;
  badge: string;
  summary: string;
  content?: string[];
  editableTemplate?: string;
};

export type InspectionState = {
  statuses: Record<string, CardStatus>;
  notes: Record<string, string>;
  askingPrice: number;
  editedContract?: string;
};
