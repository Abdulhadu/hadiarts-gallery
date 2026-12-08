import type { Metadata } from "next";
import { countryName } from "@/lib/countries";
import { formatMoney } from "@/lib/money";
import { PACKAGE_LABELS } from "@/modules/shipping/estimate";
import { shippingService } from "@/modules/services";
import { RateForm, RemoveButton, ZoneForm } from "./forms";

export const metadata: Metadata = { title: "Shipping" };

export default async function ShippingPage() {
  const result = await shippingService().table();
  return (
    <section>
      <h1 className="text-page">DHL shipping rates</h1>
      <p className="text-graphite mt-3 max-w-[70ch]">
        Group countries into zones, then add your DHL Express quotes for each package and size. A rate covers paintings
        whose longest side is up to that size. Buyers see the range on the pricing page and the order form; countries
        without a zone see “Hadi will quote shipping”.
      </p>

      <div className="border-charcoal/10 bg-canvas mt-8 border p-5">
        <h2 className="font-display text-xl">New zone</h2>
        <p className="text-graphite mt-1 text-sm">Two-letter country codes, separated by commas: US, CA, GB, AE.</p>
        <div className="mt-4">
          <ZoneForm />
        </div>
      </div>

      {!result.ok ? (
        <p role="alert" className="mt-8 text-[#a3341f]">
          Shipping zones could not be loaded. Run pnpm db:migrate, then reload.
        </p>
      ) : result.data.length === 0 ? (
        <p className="text-graphite mt-8">No zones yet. Add your first zone above.</p>
      ) : (
        <div className="mt-8 space-y-6">
          {result.data.map((zone) => (
            <section key={zone.id} aria-label={zone.name} className="border-charcoal/10 bg-canvas border p-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="font-display text-xl">{zone.name}</h2>
                  <p className="text-graphite text-sm [overflow-wrap:anywhere]">
                    {zone.countries.map(countryName).join(", ")}
                  </p>
                </div>
                <RemoveButton kind="zone" id={zone.id} label={`Delete zone ${zone.name}`} />
              </div>
              <div className="mt-4">
                <ZoneForm zone={zone} />
              </div>
              <h3 className="mt-4 font-medium">Rates</h3>
              {zone.rates.length ? (
                <ul className="border-charcoal/10 mt-2 divide-y border-y text-sm">
                  {zone.rates.map((rate) => (
                    <li key={rate.id} className="flex flex-wrap items-center justify-between gap-x-4 py-2">
                      <span>
                        {PACKAGE_LABELS[rate.packageType]}, up to {rate.maxSizeCm} cm
                      </span>
                      <span className="flex items-center gap-2">
                        {formatMoney(rate.minCents, "USD")} to {formatMoney(rate.maxCents, "USD")}
                        <RemoveButton
                          kind="rate"
                          id={rate.id}
                          label={`Remove ${rate.packageType} up to ${rate.maxSizeCm} cm`}
                        />
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-graphite mt-2 text-sm">No rates yet; buyers here see “Hadi will quote shipping”.</p>
              )}
              <div className="mt-4">
                <RateForm zoneId={zone.id} zoneName={zone.name} />
              </div>
            </section>
          ))}
        </div>
      )}
    </section>
  );
}
