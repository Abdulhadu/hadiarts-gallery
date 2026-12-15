import type { PriceRow } from "./commission-types";

export type SizePreset = { label: string; w: number; h: number };

export const PAPER_SIZES: SizePreset[] = [
  { label: "A4", w: 8.3, h: 11.7 },
  { label: "A3", w: 11.7, h: 16.5 },
  { label: "A2", w: 16.5, h: 23.4 },
  { label: "A1", w: 23.4, h: 33.1 },
  { label: "A0", w: 33.1, h: 46.8 },
];

export function canvasSizes(rows: PriceRow[]): SizePreset[] {
  return rows
    .filter((row) => row.isActive)
    .map((row) => {
      const [w = 0, h = 0] = row.sizeKey.split("x").map(Number);
      return { label: `${w}×${h}`, w, h };
    })
    .filter((preset) => preset.w > 0)
    .sort((a, b) => a.w * a.h - b.w * b.h);
}
