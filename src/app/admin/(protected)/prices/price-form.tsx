"use client";

import { useActionState } from "react";
import type { PriceRow } from "@/modules/commission/commission-types";
import { savePrice, type PriceState } from "./actions";

const inputClass = "border-charcoal/20 mt-1 block h-11 w-full rounded-[2px] border px-3 text-sm font-normal";

function dollars(cents: number | null): string {
  if (cents === null) return "";
  return cents % 100 === 0 ? String(cents / 100) : (cents / 100).toFixed(2);
}

export function PriceForm({ row }: { row: PriceRow }) {
  const [state, action, pending] = useActionState<PriceState, FormData>(savePrice, {});
  const fields = [
    ["base", "Base price (USD)", row.basePriceCents, "Empty = you confirm the price"],
    ["extraFigure", "Each extra figure", row.extraFigureCents, "Person or pet after the first"],
    ["background", "Background change", row.backgroundChangeCents, ""],
    ["rush", "Rush", row.rushCents, ""],
  ] as const;

  return (
    <form action={action} aria-label={`Prices for ${row.label}`} className="border-charcoal/10 bg-canvas border p-5">
      <input type="hidden" name="sizeKey" value={row.sizeKey} />
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="font-display text-xl">{row.label}</h2>
        <p className="text-graphite text-sm">
          {row.widthCm} × {row.heightCm} cm
        </p>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {fields.map(([name, label, cents, hint]) => (
          <label key={name} className="block text-xs font-medium">
            {label}
            <input
              name={name}
              inputMode="decimal"
              defaultValue={dollars(cents)}
              placeholder={name === "base" ? "Not set" : "0"}
              className={inputClass}
            />
            {hint ? <span className="text-graphite mt-1 block font-normal">{hint}</span> : null}
          </label>
        ))}
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-4">
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" name="isActive" defaultChecked={row.isActive} className="h-5 w-5" />
          Offer this size
        </label>
        <button
          type="submit"
          disabled={pending}
          className="bg-charcoal text-canvas hover:bg-sienna min-h-11 rounded-[2px] px-5 text-sm font-medium disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save"}
        </button>
        <p role="status" className={state.error ? "text-sm text-[#a3341f]" : "text-graphite text-sm"}>
          {state.error ?? (state.ok ? "Saved" : "")}
        </p>
      </div>
    </form>
  );
}
