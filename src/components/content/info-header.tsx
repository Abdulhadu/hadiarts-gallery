import Link from "next/link";
import { cn } from "@/lib/cn";

const PAGES = [
  { href: "/faq", label: "Questions" },
  { href: "/policies/shipping", label: "Shipping" },
  { href: "/policies/refunds", label: "Refunds and revisions" },
  { href: "/policies/privacy", label: "Privacy" },
  { href: "/policies/terms", label: "Terms" },
] as const;

type Props = { title: string; intro: string; updated?: string; current: string };

export function InfoHeader({ title, intro, updated, current }: Props) {
  return (
    <header className="info-band">
      <div className="max-w-content mx-auto px-5 pt-8 pb-14 md:px-8 md:pt-10 md:pb-20">
        <nav aria-label="Help pages" className="-mx-5 overflow-x-auto px-5 md:mx-0 md:px-0">
          <ul className="flex gap-2 whitespace-nowrap">
            {PAGES.map((page) => (
              <li key={page.href}>
                <Link
                  href={page.href}
                  aria-current={page.href === current ? "page" : undefined}
                  className={cn("info-tab", page.href === current && "info-tab--current")}
                >
                  {page.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <h1 className="text-page md:text-hero mt-12">{title}</h1>
        <p className="text-graphite mt-4 max-w-[52ch] text-lg">{intro}</p>
        {updated ? <p className="text-graphite mt-4 text-sm">Last updated {updated}</p> : null}
      </div>
    </header>
  );
}
