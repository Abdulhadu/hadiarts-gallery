import Link from "next/link";
import { FramedArtwork } from "@/components/art/framed-artwork";
import { cn } from "@/lib/cn";
import type { GalleryData } from "@/modules/catalog/gallery-page";
import { CATEGORIES } from "@/modules/catalog/gallery-page";

type Props = { title: string; intro: string; active?: string; data: GalleryData; basePath: string };

const tabs = [
  { href: "/gallery", label: "All" },
  ...Object.entries(CATEGORIES).map(([slug, c]) => ({ href: `/${slug}`, label: c.name })),
];

export function GalleryView({ title, intro, active, data, basePath }: Props) {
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

      {data.cards.length === 0 ? (
        <p className="text-graphite mt-14">New paintings are being photographed. Please check back soon.</p>
      ) : (
        <ul className="mt-12 columns-1 gap-10 sm:columns-2 lg:columns-3">
          {data.cards.map((card) => (
            <li key={card.slug} className="mb-14 break-inside-avoid px-1 pt-1">
              <Link href={card.href} className="group block">
                <FramedArtwork frame={card.frame}>
                  {card.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={card.image.src}
                      srcSet={card.image.srcSet}
                      sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw"
                      width={card.image.width}
                      height={card.image.height}
                      alt={card.image.alt}
                      loading="lazy"
                      decoding="async"
                    />
                  ) : (
                    <span className="text-graphite flex aspect-[4/5] items-center justify-center text-sm">
                      Photo coming soon
                    </span>
                  )}
                </FramedArtwork>
                <span className="font-display mt-6 block text-center text-xl">{card.title}</span>
                {card.label ? <span className="museum-label block text-center">{card.label}</span> : null}
                <span className="mt-1 block text-center text-sm">{card.price}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      {data.nextCursor ? (
        <div className="mt-6 text-center">
          <Link
            href={`${basePath}?cursor=${encodeURIComponent(data.nextCursor)}`}
            className="border-charcoal/25 hover:border-sienna inline-flex min-h-12 items-center rounded-[2px] border px-6"
          >
            More paintings
          </Link>
        </div>
      ) : null}
    </section>
  );
}
