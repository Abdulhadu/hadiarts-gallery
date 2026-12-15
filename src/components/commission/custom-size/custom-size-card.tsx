"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { formatMoney } from "@/lib/money";
import type { PriceRow } from "@/modules/commission/commission-types";
import { cmFrom, customOption, inchesFrom, matchCustomSize, type SizeUnit } from "@/modules/commission/custom-size";
import type { OrderForm } from "../commission-form";
import { FieldError, inputClass } from "../form-ui";

const WallModal = dynamic(() => import("./wall-modal").then((m) => m.WallModal), { ssr: false });

const shown = (inches: number | undefined, unit: SizeUnit) =>
  inches === undefined ? "" : String(unit === "cm" ? cmFrom(inches) : inches);

function priceLine(w: number | undefined, h: number | undefined, rows: PriceRow[]) {
  if (!w || !h) return "Enter a width and height to see the price.";
  const match = matchCustomSize(w, h, rows);
  if (match.kind === "too-small") return "The smallest size is 8 × 10 in.";
  const cents = customOption(w, h, rows)?.basePriceCents ?? null;
  if (match.kind === "quote" || cents === null) return "Hadi will confirm the price for this size.";
  return `From ${formatMoney(cents, "USD")}, priced as ${match.label}`;
}

export function CustomSizeCard({ form, prices }: { form: UseFormReturn<OrderForm>; prices: PriceRow[] }) {
  const [w, h] = form.watch(["customWidthIn", "customHeightIn"]);
  const [unit, setUnit] = useState<SizeUnit>("in");
  const [text, setText] = useState({ w: shown(w, "in"), h: shown(h, "in") });
  const [open, setOpen] = useState(false);
  const errors = form.formState.errors;

  useEffect(() => {
    setText((current) => {
      const same = (value: string, inches: number | undefined) =>
        value !== "" && inches !== undefined && inchesFrom(Number(value), unit) === inches;
      return {
        w: same(current.w, w) ? current.w : shown(w, unit),
        h: same(current.h, h) ? current.h : shown(h, unit),
      };
    });
  }, [w, h, unit]);

  function typed(key: "w" | "h", value: string) {
    setText((t) => ({ ...t, [key]: value }));
    const n = Number(value);
    const name = key === "w" ? "customWidthIn" : "customHeightIn";
    form.setValue(name, value !== "" && n > 0 ? inchesFrom(n, unit) : undefined, {
      shouldValidate: form.formState.isSubmitted || Boolean(errors[name]),
    });
  }

  function applied(size: { w: number; h: number }, nextUnit: SizeUnit) {
    setUnit(nextUnit);
    form.setValue("customWidthIn", size.w, { shouldValidate: true });
    form.setValue("customHeightIn", size.h, { shouldValidate: true });
  }

  return (
    <div
      className="border-sienna/40 -mt-1 rounded-b-[2px] border border-t-0 bg-[#fbf3ec] p-4"
      data-testid="custom-size"
    >
      <div className="grid grid-cols-[1fr_1fr_auto] items-end gap-3">
        {(["w", "h"] as const).map((key) => (
          <label key={key} className="block text-sm font-medium">
            {key === "w" ? "Width" : "Height"}
            <input
              type="number"
              inputMode="decimal"
              min="1"
              step="0.1"
              value={text[key]}
              onChange={(e) => typed(key, e.target.value)}
              aria-invalid={Boolean(key === "w" ? errors.customWidthIn : errors.customHeightIn)}
              aria-describedby={`custom-${key === "w" ? "width" : "height"}-error custom-price`}
              className={inputClass}
            />
          </label>
        ))}
        <div
          role="group"
          aria-label="Unit"
          className="border-charcoal/25 flex h-12 overflow-hidden rounded-[2px] border"
        >
          {(["in", "cm"] as const).map((u) => (
            <button
              key={u}
              type="button"
              aria-pressed={unit === u}
              onClick={() => setUnit(u)}
              className={unit === u ? "bg-charcoal w-12 text-white" : "text-charcoal w-12 bg-white"}
            >
              {u}
            </button>
          ))}
        </div>
      </div>
      <FieldError id="custom-width-error" message={errors.customWidthIn?.message} />
      <FieldError id="custom-height-error" message={errors.customHeightIn?.message} />
      <p id="custom-price" className="mt-3 text-sm" aria-live="polite" data-testid="custom-price">
        {priceLine(w, h, prices)}
      </p>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="border-charcoal text-charcoal hover:bg-charcoal mt-4 inline-flex min-h-12 items-center gap-2 rounded-[2px] border px-5 font-medium transition-colors hover:text-white"
      >
        <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.6">
          <rect x="7" y="3" width="10" height="8" />
          <path d="M3 21h18M5 21v-4a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v4" />
        </svg>
        See it on your wall
      </button>
      {open ? (
        <WallModal
          rows={prices}
          initial={w && h ? { w, h } : null}
          unit={unit}
          onApply={applied}
          onClose={() => setOpen(false)}
        />
      ) : null}
    </div>
  );
}
