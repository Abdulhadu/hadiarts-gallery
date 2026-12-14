import Link from "next/link";
import { faqItems } from "@/modules/content/faq";

export function HomeFaq() {
  return (
    <section aria-labelledby="faq-title" className="bg-canvas py-20 md:py-24">
      <div className="max-w-content mx-auto grid gap-10 px-5 md:px-8 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-20">
        <div>
          <h2 id="faq-title" className="text-section md:text-page">
            Questions buyers ask
          </h2>
          <p className="text-graphite mt-4 max-w-[34ch]">
            Revisions, drying time, shipping and refunds, answered before you order.
          </p>
          <Link href="/faq" className="text-sienna mt-6 inline-block underline underline-offset-4">
            All questions on one page
          </Link>
        </div>
        <div className="border-charcoal/10 border-t">
          {faqItems.map((item) => (
            <details key={item.question} className="faq-item border-charcoal/10 group border-b">
              <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-5">
                <span className="font-display text-xl md:text-2xl">{item.question}</span>
                <svg
                  viewBox="0 0 16 16"
                  aria-hidden="true"
                  className="text-graphite size-4 shrink-0 fill-none stroke-current stroke-[1.5] transition-transform duration-300 group-open:rotate-45"
                >
                  <path d="M8 2v12M2 8h12" />
                </svg>
              </summary>
              <div className="text-graphite max-w-[64ch] pb-6">
                <p>{item.answer}</p>
                {item.link ? (
                  <Link href={item.link.href} className="text-sienna mt-3 inline-block underline underline-offset-4">
                    {item.link.label}
                  </Link>
                ) : null}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
