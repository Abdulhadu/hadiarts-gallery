import Link from "next/link";
import type { ReactNode } from "react";
import { PaintingCard } from "@/components/art/painting-card";
import { cn } from "@/lib/cn";
import type { GalleryData } from "@/modules/catalog/gallery-page";
import { CATEGORIES } from "@/modules/catalog/gallery-page";
import { galleryPageHref } from "@/modules/catalog/gallery-links";

type Props = {
  title: string;
  intro: string;
  active?: string;
  data: GalleryData;
  basePath: string;
  children?: ReactNode;
};

const tabs = [
  { href: "/gallery", label: "All" },
  ...Object.entries(CATEGORIES).map(([slug, c]) => ({ href: `/${slug}`, label: c.name })),
];

export function GalleryView({ title, intro, active, data, basePath, children }: Props) {
  return (
    <section className="max-w-content mx-auto px-5 py-16 md:px-8">
      <h1 className="text-page md:text-hero">{title}</h1>
      <p className="text-graphite mt-4 max-w-[60ch]">{intro}</p>
      <nav aria-label="Categories" className="mt-8">
        <ul className="flex flex-wrap gap-2">
          {tabs.map((tab) => (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={tab.href === (active ?? "/gallery") ? "page" : undefined}
                className={cn(
                  "border-charcoal/20 hover:border-sienna inline-flex min-h-10 items-center rounded-[2px] border px-4 text-sm",
                  tab.href === (active ?? "/gallery") && "border-charcoal bg-charcoal text-canvas",
                )}
              >
                {tab.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {children}

      {data.cards.length === 0 ? (
        <p className="text-graphite mt-14">New paintings are being photographed. Please check back soon.</p>
      ) : (
        <ul className="mt-12 columns-1 gap-10 sm:columns-2 lg:columns-3">
          {data.cards.map((card) => (
            <li key={card.slug} className="mb-14 break-inside-avoid px-1 pt-1">
              <PaintingCard card={card} sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw" />
            </li>
          ))}
        </ul>
      )}

      {data.nextCursor ? (
        <div className="mt-6 text-center">
          <Link
            href={galleryPageHref(basePath, data.nextCursor)}
            className="border-charcoal/25 hover:border-sienna inline-flex min-h-12 items-center rounded-[2px] border px-6"
          >
            More paintings
          </Link>
        </div>
      ) : null}
    </section>
  );
}
