import { formatMoney } from "@/lib/money";
import type { PriceRow } from "./commission-types";
import { CUSTOM_MAX_SIDE, cmFrom, customOption, matchCustomSize } from "./custom-size";

export type Size = { w: number; h: number };
export type Readout = { size: string; detail: string; price: string; error: string | null };

export function readoutFor(size: Size | null, rows: PriceRow[]): Readout {
  if (!size) return { size: "Draw on the wall", detail: "Or type a size", price: "—", error: null };
  const head = `${size.w} × ${size.h} in`;
  const cm = `${cmFrom(size.w)} × ${cmFrom(size.h)} cm`;
  if (Math.max(size.w, size.h) > CUSTOM_MAX_SIDE) {
    return {
      size: head,
      detail: cm,
      price: "—",
      error: `Up to ${CUSTOM_MAX_SIDE} in a side. Write to Hadi for larger.`,
    };
  }
  const match = matchCustomSize(size.w, size.h, rows);
  if (match.kind === "too-small")
    return { size: head, detail: cm, price: "—", error: "The smallest size is 8 × 10 in." };
  const cents = match.kind === "priced" ? (customOption(size.w, size.h, rows)?.basePriceCents ?? null) : null;
  if (match.kind === "quote" || cents === null) {
    return { size: head, detail: `${cm} · Hadi confirms the price`, price: "Quote", error: null };
  }
  return { size: head, detail: `${cm} · priced as ${match.label}`, price: formatMoney(cents, "USD"), error: null };
}
