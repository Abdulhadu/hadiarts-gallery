import type { Metadata } from "next";
import { priceService } from "@/modules/services";
import { PriceForm } from "./price-form";

export const metadata: Metadata = { title: "Prices" };

export default async function PricesPage() {
  const result = await priceService().listAll();
  return (
    <section>
      <h1 className="text-page">Commission prices</h1>
      <p className="text-graphite mt-3 max-w-[65ch]">
        These prices show on the commission form. Leave a base price empty and buyers see “Hadi will confirm the price"
        for that size. Extras are added on top: each figure after the first, a background change, and rush.
      </p>
      {result.ok ? (
        <div className="mt-8 space-y-5">
          {result.data.map((row) => (
            <PriceForm key={row.sizeKey} row={row} />
          ))}
        </div>
      ) : (
        <p role="alert" className="mt-8 text-[#a3341f]">
          The price list could not be loaded. Run pnpm db:migrate, then reload.
        </p>
      )}
    </section>
  );
}
