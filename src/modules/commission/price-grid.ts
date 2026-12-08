import { formatMoney } from "@/lib/money";
import type { PriceRow } from "./commission-types";

export type PriceGridRow = {
  sizeKey: string;
  label: string;
  cm: string;
  figures: string[];
  background: string;
  rush: string;
};

const FIGURES = [1, 2, 3];

function extra(row: PriceRow, cents: number): string {
  if (row.basePriceCents === null) return "Ask Hadi";
  return cents === 0 ? "Included" : `+${formatMoney(cents, "USD")}`;
}

export function priceGrid(rows: PriceRow[]): PriceGridRow[] {
  return rows.map((row) => ({
    sizeKey: row.sizeKey,
    label: row.label,
    cm: `${row.widthCm} × ${row.heightCm} cm`,
    figures: FIGURES.map((n) =>
      row.basePriceCents === null
        ? "Hadi will confirm"
        : formatMoney(row.basePriceCents + (n - 1) * row.extraFigureCents, "USD"),
    ),
    background: extra(row, row.backgroundChangeCents),
    rush: extra(row, row.rushCents),
  }));
}
