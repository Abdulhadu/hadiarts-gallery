import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/seo/json-ld";
import { faqItems } from "@/modules/content/faq";
import { faqJsonLd } from "@/modules/seo/structured-data";

export const metadata: Metadata = {
  alternates: { canonical: "/faq" },
  title: "Questions and answers",
  description: "Revisions, drying and shipping times, refunds, payment and how to reach Hadi.",
};

export default function FaqPage() {
  return (
    <section className="max-w-content mx-auto px-5 py-14 md:px-8 md:py-16">
      <JsonLd data={faqJsonLd(faqItems)} />
      <h1 className="text-page md:text-hero">Questions and answers</h1>
      <dl className="mt-12 max-w-[68ch] divide-y divide-[color:var(--color-charcoal)]/10">
        {faqItems.map((item) => (
          <div key={item.question} className="py-7">
            <dt className="font-display text-2xl">{item.question}</dt>
            <dd className="text-graphite mt-3">
              <p>{item.answer}</p>
              {item.link ? (
                <Link href={item.link.href} className="text-sienna mt-3 inline-block underline underline-offset-4">
                  {item.link.label}
                </Link>
              ) : null}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}
