import Link from "next/link";
import { FramedArtwork } from "@/components/art/framed-artwork";
import { ButtonLink } from "@/components/ui/button-link";
import type { HomeWork } from "@/modules/catalog/home-works";
import { ShowMore } from "./show-more";

const FIRST = 12;

function Work({ work }: { work: HomeWork }) {
  return (
    <li className="mb-14 break-inside-avoid px-1 pt-1">
      <Link href={work.href} className="group block">
        <FramedArtwork frame={work.frame}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={work.image.src}
            srcSet={work.image.srcSet}
            sizes="(min-width: 1024px) 30vw, (min-width: 640px) 45vw, 90vw"
            width={work.image.width}
            height={work.image.height}
            alt={work.image.alt}
            style={work.image.style}
            loading="lazy"
            decoding="async"
          />
        </FramedArtwork>
        <p className="font-display mt-6 text-center text-xl">{work.title}</p>
        {work.label ? <p className="museum-label text-center">{work.label}</p> : null}
      </Link>
    </li>
  );
}

export function FeaturedWorks({ works, total }: { works: readonly HomeWork[]; total: number }) {
  if (works.length === 0) return null;
  const first = works.slice(0, FIRST);
  const more = works.slice(FIRST);
  return (
    <section aria-labelledby="featured-title" className="bg-wall py-20 md:py-24">
      <div className="max-w-content mx-auto px-5 md:px-8">
        <h2 id="featured-title" className="text-section md:text-page">
          On the walls now
        </h2>
        <p className="text-graphite mt-3 max-w-[52ch]">
          A mix from every room of the gallery: portraits, abstract, nature and calligraphy.
        </p>
        <ul className="mt-12 columns-1 gap-10 sm:columns-2 lg:columns-3">
          {first.map((work) => (
            <Work key={work.slug} work={work} />
          ))}
        </ul>
        {more.length > 0 ? (
          <ShowMore label={`Show ${more.length} more`}>
            <ul className="columns-1 gap-10 sm:columns-2 lg:columns-3">
              {more.map((work) => (
                <Work key={work.slug} work={work} />
              ))}
            </ul>
          </ShowMore>
        ) : null}
        <div className="border-charcoal/10 mt-14 flex flex-col items-center gap-3 border-t pt-12 text-center">
          <ButtonLink href="/gallery" className="min-h-14 px-10 text-base">
            View the full gallery{total > 0 ? ` (${total} paintings)` : ""}
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
