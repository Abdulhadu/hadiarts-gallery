import Link from "next/link";
import { FramedArtwork } from "@/components/art/framed-artwork";
import { PlaceholderCanvas } from "@/components/art/placeholder-canvas";
import { ButtonLink } from "@/components/ui/button-link";
import type { HomeWork } from "@/modules/catalog/home-works";
import { featuredWorks, formatSize } from "@/modules/catalog/sample-works";

function Caption({ title, label }: { title: string; label?: string }) {
  return (
    <>
      <p className="font-display mt-6 text-center text-xl">{title}</p>
      {label ? <p className="museum-label text-center">{label}</p> : null}
    </>
  );
}

function RealWork({ work }: { work: HomeWork }) {
  return (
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
          loading="lazy"
          decoding="async"
        />
      </FramedArtwork>
      <Caption title={work.title} label={work.label} />
    </Link>
  );
}

export function FeaturedWorks({ works }: { works: readonly HomeWork[] }) {
  return (
    <section aria-labelledby="featured-title" className="bg-wall py-20 md:py-24">
      <div className="max-w-content mx-auto px-5 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 id="featured-title" className="text-section md:text-page">
            On the walls now
          </h2>
          <ButtonLink href="/gallery" variant="ghost-dark">
            See the full gallery
          </ButtonLink>
        </div>
        <ul className="mt-12 columns-1 gap-10 sm:columns-2 lg:columns-3">
          {works.length
            ? works.map((work) => (
                <li key={work.slug} className="mb-14 break-inside-avoid px-1 pt-1">
                  <RealWork work={work} />
                </li>
              ))
            : featuredWorks.map((work) => (
                <li key={work.slug} className="mb-14 break-inside-avoid px-1 pt-1">
                  <Link href="/gallery" className="group block">
                    <FramedArtwork frame="walnut">
                      <PlaceholderCanvas
                        palette={work.palette}
                        ratio={work.widthIn / work.heightIn}
                        label={work.title}
                        className="shadow-none"
                      />
                    </FramedArtwork>
                    <Caption title={work.title} label={`${work.medium}, ${formatSize(work)}`} />
                  </Link>
                </li>
              ))}
        </ul>
      </div>
    </section>
  );
}
