import type { PriceOption } from "./pricing";

export const SIZE_KEYS = ["12x16", "16x20", "18x24", "24x36", "30x40"] as const;
export type SizeKey = (typeof SIZE_KEYS)[number];

export const COMMISSION_TYPES = [
  { key: "memorial", label: "Memorial portrait", hint: "A loved one remembered" },
  { key: "pet", label: "Pet portrait", hint: "Dogs, cats, horses and more" },
  { key: "family", label: "Family portrait", hint: "Parents, children, grandparents" },
  { key: "couple", label: "Couple portrait", hint: "Weddings, anniversaries" },
  { key: "abstract", label: "Abstract", hint: "Colour and texture for your space" },
  { key: "landscape", label: "Landscape", hint: "A place that matters to you" },
  { key: "copy", label: "Copy of a painting", hint: "A favourite artwork, painted again" },
] as const;
export type CommissionType = (typeof COMMISSION_TYPES)[number]["key"];

export type PriceRow = PriceOption & { widthCm: number; heightCm: number; isActive: boolean };

export type PriceUpdate = Pick<
  PriceRow,
  "basePriceCents" | "extraFigureCents" | "backgroundChangeCents" | "rushCents" | "isActive"
>;

export interface PriceStore {
  list(): Promise<PriceRow[]>;
  update(sizeKey: string, update: PriceUpdate): Promise<boolean>;
}
