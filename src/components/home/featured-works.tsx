import Link from "next/link";
import { PlaceholderCanvas } from "@/components/art/placeholder-canvas";
import { ButtonLink } from "@/components/ui/button-link";
import type { HomeWork } from "@/modules/catalog/home-works";
import { featuredWorks, formatSize } from "@/modules/catalog/sample-works";

const frame =
  "group-hover:outline-gold outline-1 outline-offset-4 outline-transparent transition-[outline-color] duration-300";

function RealWork({ work }: { work: HomeWork }) {
  return (
    <Link href={work.href} className="group block">
      <div className={frame}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={work.image.src}
          srcSet={work.image.srcSet}
          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
          width={work.image.width}
          height={work.image.height}
          alt={work.image.alt}
          loading="lazy"
          decoding="async"
          className="h-auto w-full"
        />
      </div>
      <p className="font-display mt-4 text-xl">{work.title}</p>
      {work.label ? <p className="museum-label">{work.label}</p> : null}
    </Link>
  );
}

export function FeaturedWorks({ works }: { works: readonly HomeWork[] }) {
  return (
    <section aria-labelledby="featured-title" className="bg-canvas py-24">
      <div className="max-w-content mx-auto px-5 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 id="featured-title" className="text-section md:text-page">
            On the walls now
          </h2>
          <ButtonLink href="/gallery" variant="ghost-dark">
            See the full gallery
          </ButtonLink>
        </div>
        <ul className="mt-12 columns-1 gap-6 sm:columns-2 lg:columns-3">
          {works.length
            ? works.map((work) => (
                <li key={work.slug} className="mb-10 break-inside-avoid">
                  <RealWork work={work} />
                </li>
              ))
            : featuredWorks.map((work) => (
                <li key={work.slug} className="mb-10 break-inside-avoid">
                  <Link href={`/art/${work.slug}`} className="group block">
                    <div className={frame}>
                      <PlaceholderCanvas
                        palette={work.palette}
                        ratio={work.widthIn / work.heightIn}
                        label={work.title}
                        className="shadow-none"
                      />
                    </div>
                    <p className="font-display mt-4 text-xl">{work.title}</p>
                    <p className="museum-label">
                      {work.medium}, {formatSize(work)}
                    </p>
                  </Link>
                </li>
              ))}
        </ul>
      </div>
    </section>
  );
}
