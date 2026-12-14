import Link from "next/link";
import { FaqList } from "@/components/content/faq-list";
import { faqItems } from "@/modules/content/faq";

export function HomeFaq() {
  return (
    <section aria-labelledby="faq-title" className="spotlight-art text-canvas py-20 md:py-28">
      <div className="max-w-content mx-auto grid gap-12 px-5 md:px-8 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-20">
        <div>
          <h2 id="faq-title" className="text-section md:text-page">
            Questions buyers ask
          </h2>
          <p className="text-canvas/70 mt-4 max-w-[34ch]">
            Revisions, drying time, shipping and refunds, answered before you order.
          </p>
          <Link
            href="/faq"
            className="text-gold mt-8 inline-block underline decoration-1 underline-offset-4 hover:no-underline"
          >
            All questions on one page
          </Link>
        </div>
        <FaqList items={faqItems} tone="dark" />
      </div>
    </section>
  );
}
