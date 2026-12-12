"use client";

import { useState } from "react";
import { track } from "@/lib/analytics";
import { estimateShipping, type RateTable } from "@/modules/shipping/estimate";
import { estimateText } from "@/modules/shipping/estimate-text";

type Size = { sizeKey: string; label: string; widthCm: number; heightCm: number };
type Props = { table: RateTable; sizes: Size[]; countries: { code: string; name: string }[] };

const field = "border-charcoal/25 bg-canvas mt-2 block h-12 w-full rounded-[2px] border px-3 text-base";

export function ShippingCalculator({ table, sizes, countries }: Props) {
  const [country, setCountry] = useState("");
  const [sizeKey, setSizeKey] = useState(sizes[1]?.sizeKey ?? sizes[0]?.sizeKey ?? "");
  const size = sizes.find((s) => s.sizeKey === sizeKey);
  const lines = country && size ? estimateText(estimateShipping(table, country, size), country) : [];

  return (
    <div className="bg-canvas p-6" data-testid="shipping-calculator">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block font-medium">
          Ship to
          <select
            value={country}
            onChange={(e) => {
              setCountry(e.target.value);
              if (e.target.value)
                track("shipping_estimated", { country: e.target.value, size: sizeKey, source: "pricing" });
            }}
            className={field}
          >
            <option value="">Choose a country</option>
            {countries.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="block font-medium">
          Painting size
          <select value={sizeKey} onChange={(e) => setSizeKey(e.target.value)} className={field}>
            {sizes.map((s) => (
              <option key={s.sizeKey} value={s.sizeKey}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div aria-live="polite" className="mt-5 min-h-12" data-testid="shipping-estimate">
        {lines.length ? (
          <>
            <p className="font-medium">DHL Express, with tracking</p>
            <ul className="mt-1 space-y-1">
              {lines.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
            <p className="text-graphite mt-2 text-sm">
              The exact amount is on your invoice. Import duties, if any, are set by your country.
            </p>
          </>
        ) : (
          <p className="text-graphite">Choose a country to see the DHL Express range.</p>
        )}
      </div>
    </div>
  );
}
