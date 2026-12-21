import type { Metadata } from "next";
import { CommissionForm } from "@/components/commission/commission-form";
import { countryOptions } from "@/lib/countries";
import { env } from "@/lib/env";
import { site } from "@/lib/site";
import { whatsappLink } from "@/lib/whatsapp";
import { loadPrices } from "./load-prices";
import { loadRateTable } from "./load-shipping";

export const revalidate = 86400;

export const metadata: Metadata = {
  alternates: { canonical: "/commission" },
  title: "Commission a painting",
  description: "Order a hand-painted portrait, pet portrait or landscape from your photos. Five short steps.",
};

const PROCESS = [
  ["You send your photos", "Choose the subject and size, add your photos and a few notes."],
  ["Hadi replies with a price", "The final price and a DHL shipping quote arrive by email."],
  ["You approve a sketch", "After payment Hadi sketches the composition and sends it to you first."],
  ["Painted and shipped", "The finished painting is shipped by DHL Express with tracking."],
] as const;

export default async function CommissionPage() {
  const [prices, table] = await Promise.all([loadPrices(), loadRateTable()]);
  const siteKey = env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const ready = prices.length > 0 && Boolean(siteKey);
  return (
    <section className="max-w-content mx-auto px-5 py-14 md:px-8 md:py-16">
      <h1 className="text-page md:text-hero">Commission a painting</h1>
      <p className="text-graphite mt-4 max-w-[60ch]">
        A portrait painted by hand from your photographs. Tell Hadi what you would like; you pay only after you agree
        the price.
      </p>
      <div className="mt-12 grid gap-14 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-16">
        <div className="min-w-0">
          {ready ? (
            <CommissionForm prices={prices} siteKey={siteKey!} countries={countryOptions()} table={table} />
          ) : (
            <p className="bg-canvas p-6">
              The order form is being set up. Message Hadi on{" "}
              <a
                href={whatsappLink(site.whatsappNumber)}
                className="text-sienna underline underline-offset-4"
                data-event="whatsapp_clicked"
                data-source="commission"
              >
                WhatsApp
              </a>{" "}
              and he will take your order there.
            </p>
          )}
        </div>
        <aside aria-labelledby="process-title" className="lg:sticky lg:top-28 lg:self-start">
          <h2 id="process-title" className="font-display text-2xl">
            How it works
          </h2>
          <ol className="mt-6 space-y-6">
            {PROCESS.map(([title, text], i) => (
              <li key={title} className="flex gap-4">
                <span className="border-sienna text-sienna flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-sm">
                  {i + 1}
                </span>
                <span>
                  <span className="block font-medium">{title}</span>
                  <span className="text-graphite block text-sm">{text}</span>
                </span>
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </section>
  );
}
