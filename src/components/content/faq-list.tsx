import Link from "next/link";
import type { FaqItem } from "@/modules/content/faq";

type Props = { items: readonly FaqItem[]; tone: "light" | "dark"; openFirst?: boolean };

export function FaqList({ items, tone, openFirst = false }: Props) {
  return (
    <div className={`faq-list faq-list--${tone}`}>
      {items.map((item, i) => (
        <details key={item.question} className="faq-item group" open={openFirst && i === 0}>
          <summary className="faq-summary">
            <span className="font-display text-xl leading-snug md:text-2xl">{item.question}</span>
            <span className="faq-plus" aria-hidden="true">
              <svg viewBox="0 0 16 16">
                <path d="M8 3v10M3 8h10" />
              </svg>
            </span>
          </summary>
          <div className="faq-answer">
            <p>{item.answer}</p>
            {item.link ? (
              <Link href={item.link.href} className="faq-link">
                {item.link.label}
              </Link>
            ) : null}
          </div>
        </details>
      ))}
    </div>
  );
}
