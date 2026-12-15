"use client";

import type { UseFormReturn } from "react-hook-form";
import { formatMoney } from "@/lib/money";
import { COMMISSION_TYPES, type PriceRow } from "@/modules/commission/commission-types";
import { CUSTOM_KEY, selectedSize } from "@/modules/commission/custom-size";
import type { PriceOption } from "@/modules/commission/pricing";
import { CustomSizeCard } from "./custom-size/custom-size-card";
import type { OrderForm } from "./commission-form";
import { CheckRow, ChoiceCard, FieldError, StepHeading } from "./form-ui";

export const FIGURE_TYPES = ["memorial", "pet", "family", "couple"];

function plus(row: PriceOption | undefined, cents: number | undefined) {
  if (!row || row.basePriceCents === null || !cents) return null;
  return `+${formatMoney(cents, "USD")}`;
}

export function StepType({ form }: { form: UseFormReturn<OrderForm> }) {
  const type = form.watch("type");
  return (
    <fieldset>
      <legend className="sr-only">What would you like painted?</legend>
      <StepHeading
        title="What would you like painted?"
        intro="Choose the closest match. You can explain the details later."
      />
      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        {COMMISSION_TYPES.map((option) => (
          <ChoiceCard
            key={option.key}
            name="type"
            value={option.key}
            checked={type === option.key}
            onChange={() => form.setValue("type", option.key, { shouldValidate: true })}
            title={option.label}
            detail={option.hint}
          />
        ))}
      </div>
      <FieldError id="type-error" message={form.formState.errors.type?.message} />
    </fieldset>
  );
}

export function StepSize({ form, prices }: { form: UseFormReturn<OrderForm>; prices: PriceRow[] }) {
  const [type, sizeKey, figures, customWidthIn, customHeightIn] = form.watch([
    "type",
    "sizeKey",
    "figures",
    "customWidthIn",
    "customHeightIn",
  ]);
  const selected = selectedSize({ sizeKey, customWidthIn, customHeightIn }, prices)?.option;
  const errors = form.formState.errors;
  return (
    <div>
      <StepHeading title="Size and extras" intro="Sizes are the canvas in inches. Bigger sizes suit more figures." />
      <fieldset className="mt-6">
        <legend className="font-medium">Canvas size</legend>
        <div className="mt-3 grid gap-3">
          {prices.map((row) => (
            <ChoiceCard
              key={row.sizeKey}
              name="sizeKey"
              value={row.sizeKey}
              checked={sizeKey === row.sizeKey}
              onChange={() => form.setValue("sizeKey", row.sizeKey as OrderForm["sizeKey"], { shouldValidate: true })}
              title={row.label}
              detail={`${row.widthCm} × ${row.heightCm} cm`}
              aside={
                row.basePriceCents === null ? (
                  <span className="text-graphite">Price confirmed by Hadi</span>
                ) : (
                  `From ${formatMoney(row.basePriceCents, "USD")}`
                )
              }
            />
          ))}
          <div>
            <ChoiceCard
              name="sizeKey"
              value={CUSTOM_KEY}
              checked={sizeKey === CUSTOM_KEY}
              onChange={() => form.setValue("sizeKey", CUSTOM_KEY, { shouldValidate: true })}
              title="Custom size"
              detail="Any size from 8 × 10 in. See it on your wall before you choose."
              aside={<span className="text-graphite">Priced by size</span>}
            />
            {sizeKey === CUSTOM_KEY ? <CustomSizeCard form={form} prices={prices} /> : null}
          </div>
        </div>
        <FieldError id="size-error" message={errors.sizeKey?.message} />
      </fieldset>

      {FIGURE_TYPES.includes(type) ? (
        <div className="mt-8">
          <p id="figures-label" className="font-medium">
            People or pets in the painting
          </p>
          <div className="mt-3 flex items-center gap-3" role="group" aria-labelledby="figures-label">
            <button
              type="button"
              aria-label="One fewer"
              disabled={figures <= 1}
              onClick={() => form.setValue("figures", figures - 1)}
              className="border-charcoal/25 h-12 w-12 rounded-[2px] border text-xl disabled:opacity-40"
            >
              −
            </button>
            <output aria-live="polite" className="w-10 text-center text-xl tabular-nums" data-testid="figures">
              {figures}
            </output>
            <button
              type="button"
              aria-label="One more"
              disabled={figures >= 6}
              onClick={() => form.setValue("figures", figures + 1)}
              className="border-charcoal/25 h-12 w-12 rounded-[2px] border text-xl disabled:opacity-40"
            >
              +
            </button>
            {plus(selected, selected?.extraFigureCents) ? (
              <span className="text-graphite text-sm">
                {plus(selected, selected?.extraFigureCents)} each after the first
              </span>
            ) : null}
          </div>
        </div>
      ) : null}

      <fieldset className="mt-8 grid gap-3">
        <legend className="mb-3 font-medium">Extras</legend>
        <CheckRow
          {...form.register("background")}
          label="Background change"
          detail="Replace or simplify the photo's background"
          aside={plus(selected, selected?.backgroundChangeCents)}
        />
        <CheckRow
          {...form.register("rush")}
          label="Rush"
          detail="Painted ahead of the queue"
          aside={plus(selected, selected?.rushCents)}
        />
      </fieldset>
    </div>
  );
}
