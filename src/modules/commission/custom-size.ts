import type { PriceRow } from "./commission-types";
import type { PriceOption } from "./pricing";

export const CUSTOM_KEY = "custom";
export const CUSTOM_MIN = { short: 8, long: 10 } as const;
export const CUSTOM_MAX_SIDE = 120;
export const CUSTOM_PRICED_MAX = { short: 36, long: 48 } as const;
export const SMALL_SURCHARGE_CENTS = 1000;
const SMALL_KEY = "12x16";
const LARGEST_KEY = "30x40";
const FIT_TOLERANCE_IN = 0.2;
const CM_PER_INCH = 2.54;

export type SizeUnit = "in" | "cm";

export type CustomMatch =
  { kind: "too-small" } | { kind: "quote" } | { kind: "priced"; row: PriceRow; label: string; surcharge: boolean };

const tenth = (value: number) => Math.round(value * 10) / 10;

export function inchesFrom(value: number, unit: SizeUnit): number {
  return tenth(unit === "cm" ? value / CM_PER_INCH : value);
}

export function cmFrom(inches: number): number {
  return Math.round(inches * CM_PER_INCH);
}

function rowInches(row: PriceRow): [number, number] {
  const [w = 0, h = 0] = row.sizeKey.split("x").map(Number);
  return [Math.min(w, h), Math.max(w, h)];
}

function bySize(rows: PriceRow[]) {
  return rows
    .filter((row) => row.isActive)
    .map((row) => ({ row, dims: rowInches(row) }))
    .filter(({ dims }) => dims[0] > 0)
    .sort((a, b) => a.dims[0] * a.dims[1] - b.dims[0] * b.dims[1]);
}

export function matchCustomSize(width: number, height: number, rows: PriceRow[]): CustomMatch {
  const short = Math.min(width, height);
  const long = Math.max(width, height);
  if (short < CUSTOM_MIN.short || long < CUSTOM_MIN.long) return { kind: "too-small" };
  const sized = bySize(rows);
  const within = (a: number, b: number) => a <= b + FIT_TOLERANCE_IN;
  const fit = sized.find(({ dims }) => within(short, dims[0]) && within(long, dims[1]));
  if (fit) {
    const exact = Math.abs(fit.dims[0] - short) <= FIT_TOLERANCE_IN && Math.abs(fit.dims[1] - long) <= FIT_TOLERANCE_IN;
    return { kind: "priced", row: fit.row, label: fit.row.label, surcharge: fit.row.sizeKey === SMALL_KEY && !exact };
  }
  const largest = sized.find(({ row }) => row.sizeKey === LARGEST_KEY);
  if (largest && within(short, CUSTOM_PRICED_MAX.short) && within(long, CUSTOM_PRICED_MAX.long)) {
    return { kind: "priced", row: largest.row, label: largest.row.label, surcharge: false };
  }
  return { kind: "quote" };
}

export function customLabel(width: number, height: number): string {
  return `${width} × ${height} in (custom)`;
}

export function customOption(width: number, height: number, rows: PriceRow[]): PriceOption | null {
  const match = matchCustomSize(width, height, rows);
  if (match.kind === "too-small") return null;
  const label = customLabel(width, height);
  if (match.kind === "quote") {
    const largest = bySize(rows).at(-1)?.row;
    return {
      sizeKey: CUSTOM_KEY,
      label,
      basePriceCents: null,
      extraFigureCents: largest?.extraFigureCents ?? 0,
      backgroundChangeCents: largest?.backgroundChangeCents ?? 0,
      rushCents: largest?.rushCents ?? 0,
    };
  }
  const { row } = match;
  const base = row.basePriceCents === null ? null : row.basePriceCents + (match.surcharge ? SMALL_SURCHARGE_CENTS : 0);
  return {
    sizeKey: CUSTOM_KEY,
    label,
    basePriceCents: base,
    extraFigureCents: row.extraFigureCents,
    backgroundChangeCents: row.backgroundChangeCents,
    rushCents: row.rushCents,
  };
}

export function sizeText(selections: Record<string, unknown>): string | null {
  const { sizeKey, customWidthIn: w, customHeightIn: h } = selections;
  if (sizeKey === CUSTOM_KEY) return typeof w === "number" && typeof h === "number" ? customLabel(w, h) : "Custom size";
  return typeof sizeKey === "string" ? `${sizeKey.replace("x", " × ")} in` : null;
}

export type SizeChoice = { sizeKey?: string; customWidthIn?: number; customHeightIn?: number };
export type SelectedSize = { option: PriceOption; widthCm: number; heightCm: number };

export function selectedSize(choice: SizeChoice, rows: PriceRow[]): SelectedSize | null {
  if (choice.sizeKey === CUSTOM_KEY) {
    const { customWidthIn: w, customHeightIn: h } = choice;
    if (!w || !h) return null;
    const option = customOption(w, h, rows);
    return option ? { option, widthCm: cmFrom(w), heightCm: cmFrom(h) } : null;
  }
  const row = rows.find((r) => r.sizeKey === choice.sizeKey);
  return row ? { option: row, widthCm: row.widthCm, heightCm: row.heightCm } : null;
}
