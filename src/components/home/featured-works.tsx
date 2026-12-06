import Link from "next/link";
import { PlaceholderCanvas } from "@/components/art/placeholder-canvas";
import { ButtonLink } from "@/components/ui/button-link";
import { featuredWorks, formatSize } from "@/modules/catalog/sample-works";

export function FeaturedWorks() {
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
          {featuredWorks.map((work) => (
            <li key={work.slug} className="mb-10 break-inside-avoid">
              <Link href={`/art/${work.slug}`} className="group block">
                <div className="group-hover:outline-gold outline-1 outline-offset-4 outline-transparent transition-[outline-color] duration-300">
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
