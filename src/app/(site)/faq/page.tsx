import type { Metadata } from "next";
import { AskHadi } from "@/components/content/ask-hadi";
import { InfoHeader } from "@/components/content/info-header";
import { FaqList } from "@/components/content/faq-list";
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
    <article>
      <JsonLd data={faqJsonLd(faqItems)} />
      <InfoHeader
        title="Questions and answers"
        intro="Revisions, drying time, shipping, refunds and payment, answered before you order."
        current="/faq"
      />
      <div className="max-w-content mx-auto px-5 py-16 md:px-8 md:py-20">
        <div className="max-w-[56rem]">
          <FaqList items={faqItems} tone="light" openFirst />
          <AskHadi />
        </div>
      </div>
    </article>
  );
}
