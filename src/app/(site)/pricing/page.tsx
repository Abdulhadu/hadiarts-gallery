import Link from "next/link";
import type { Metadata } from "next";
import { ShippingCalculator } from "@/components/pricing/shipping-calculator";
import { ButtonLink } from "@/components/ui/button-link";
import { countryOptions } from "@/lib/countries";
import { priceGrid } from "@/modules/commission/price-grid";
import { loadPrices } from "../commission/load-prices";
import { loadRateTable } from "../commission/load-shipping";

export const revalidate = 86400;

export const metadata: Metadata = {
  alternates: { canonical: "/pricing" },
  title: "Pricing and shipping",
  description:
    "Prices for hand-painted portraits by size and number of people or pets, extras, and DHL Express shipping.",
};

const HEADS = ["1 person or pet", "2", "3"];

export default async function PricingPage() {
  const [prices, table] = await Promise.all([loadPrices(), loadRateTable()]);
  const grid = priceGrid(prices);
  return (
    <section className="max-w-content mx-auto px-5 py-14 md:px-8 md:py-16">
      <h1 className="text-page md:text-hero">Pricing and shipping</h1>
      <p className="text-graphite mt-4 max-w-[60ch]">
        Every painting is made by hand to order. Prices are in US dollars, by canvas size and how many people or pets
        are in the painting. You pay only after you agree the final price.
      </p>

      <h2 className="text-section mt-14">Painting prices</h2>
      {grid.length === 0 ? (
        <p className="bg-canvas mt-6 p-6">Prices are being set up. Ask Hadi for a quote on the commission page.</p>
      ) : (
        <>
          <table className="mt-6 hidden w-full border-collapse text-left md:table" data-testid="price-table">
            <thead className="border-charcoal/15 text-graphite border-b text-sm">
              <tr>
                <th className="py-3 pr-4 font-medium">Canvas size</th>
                {HEADS.map((h) => (
                  <th key={h} className="py-3 pr-4 font-medium">
                    {h}
                  </th>
                ))}
                <th className="py-3 pr-4 font-medium">Background change</th>
                <th className="py-3 font-medium">Rush</th>
              </tr>
            </thead>
            <tbody>
              {grid.map((row) => (
                <tr key={row.sizeKey} className="border-charcoal/8 border-b">
                  <td className="py-4 pr-4">
                    <span className="font-medium">{row.label}</span>
                    <span className="text-graphite block text-sm">{row.cm}</span>
                  </td>
                  {row.figures.map((price, i) => (
                    <td key={i} className="py-4 pr-4">
                      {price}
                    </td>
                  ))}
                  <td className="py-4 pr-4">{row.background}</td>
                  <td className="py-4">{row.rush}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="mt-6 space-y-4 md:hidden" data-testid="price-cards">
            {grid.map((row) => (
              <li key={row.sizeKey} className="bg-canvas p-5">
                <p className="font-medium">
                  {row.label} <span className="text-graphite font-normal">· {row.cm}</span>
                </p>
                <dl className="mt-3 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-sm">
                  {row.figures.map((price, i) => (
                    <div key={i} className="contents">
                      <dt className="text-graphite">{i === 0 ? "1 person or pet" : `${i + 1} people or pets`}</dt>
                      <dd>{price}</dd>
                    </div>
                  ))}
                  <dt className="text-graphite">Background change</dt>
                  <dd>{row.background}</dd>
                  <dt className="text-graphite">Rush</dt>
                  <dd>{row.rush}</dd>
                </dl>
              </li>
            ))}
          </ul>
          <p className="text-graphite mt-4 text-sm">
            More than 3? Each extra person or pet adds the same amount again, up to 6.
          </p>
        </>
      )}

      <h2 className="text-section mt-16">Drying time</h2>
      <p className="text-graphite mt-3 max-w-[60ch]" data-testid="drying-time">
        Oil paint must dry before a painting can be packed. Each painting needs at least 7 to 10 days, and larger or
        thickly textured pieces about 15 days, so 1 to 3 weeks depending on size and texture.
      </p>

      <h2 className="text-section mt-16">Shipping by DHL Express</h2>
      <p className="text-graphite mt-3 max-w-[60ch]">
        Paintings travel by DHL Express with tracking. Pick your country and size to see the usual range.
      </p>
      <div className="mt-6 max-w-3xl">
        <ShippingCalculator table={table} sizes={prices} countries={countryOptions()} />
      </div>

      <p className="text-graphite mt-4 max-w-[60ch]">
        When your painting is dispatched, Hadi emails you a video of it being packed. See the{" "}
        <Link href="/policies/shipping" className="text-sienna underline underline-offset-4">
          shipping policy
        </Link>{" "}
        for damage in transit.
      </p>

      <div className="mt-16">
        <ButtonLink href="/commission">Commission a painting</ButtonLink>
      </div>
    </section>
  );
}
