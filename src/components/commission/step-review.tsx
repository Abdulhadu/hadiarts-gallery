"use client";

import type { UseFormReturn } from "react-hook-form";
import { countryName } from "@/lib/countries";
import { formatMoney } from "@/lib/money";
import { COMMISSION_TYPES, type PriceRow } from "@/modules/commission/commission-types";
import { selectedSize } from "@/modules/commission/custom-size";
import { quoteCommission } from "@/modules/commission/pricing";
import type { OrderForm } from "./commission-form";
import { StepHeading } from "./form-ui";

type Props = { form: UseFormReturn<OrderForm>; prices: PriceRow[]; onEdit: (step: number) => void };

export function StepReview({ form, prices, onEdit }: Props) {
  const v = form.watch();
  const option = selectedSize(v, prices)?.option;
  const quote = option ? quoteCommission(option, v) : null;
  const rows: [string, string, number][] = [
    ["Painting", COMMISSION_TYPES.find((t) => t.key === v.type)?.label ?? "", 1],
    ["Size", option?.label ?? "", 2],
    ["Photos", `${v.photos.length} uploaded`, 3],
    ["Name", v.name, 4],
    ["Email", v.email, 4],
    ["Ships to", v.country ? countryName(v.country) : "", 4],
  ];
  return (
    <div>
      <StepHeading
        title="Check and send"
        intro="Nothing is charged now. Hadi replies with the final price and a shipping quote."
      />
      <dl className="border-charcoal/12 mt-6 divide-y border-y">
        {rows.map(([term, value, step]) => (
          <div key={term} className="flex items-baseline gap-4 py-3">
            <dt className="text-graphite w-24 shrink-0 text-sm">{term}</dt>
            <dd className="min-w-0 flex-1 break-words">{value}</dd>
            <button
              type="button"
              onClick={() => onEdit(step)}
              className="text-sienna text-sm underline underline-offset-4"
              aria-label={`Change ${term.toLowerCase()}`}
            >
              Change
            </button>
          </div>
        ))}
      </dl>
      {quote ? (
        <div className="bg-canvas mt-6 p-5" data-testid="price-summary">
          <ul className="space-y-2">
            {quote.lines.map((line) => (
              <li key={line.label} className="flex justify-between gap-4">
                <span>{line.label}</span>
                <span>{line.cents === null ? "" : formatMoney(line.cents, "USD")}</span>
              </li>
            ))}
          </ul>
          <p className="border-charcoal/12 mt-4 flex justify-between gap-4 border-t pt-4 font-medium">
            <span>Estimated total</span>
            <span>
              {quote.totalCents === null ? "Hadi will confirm the price" : formatMoney(quote.totalCents, "USD")}
            </span>
          </p>
          <p className="text-graphite mt-2 text-sm">Shipping is quoted on your invoice.</p>
        </div>
      ) : null}
    </div>
  );
}
