import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FramedArtwork } from "@/components/art/framed-artwork";
import { ButtonLink } from "@/components/ui/button-link";
import { env } from "@/lib/env";
import { toHomeWorks, type HomeWork } from "@/modules/catalog/home-works";
import { catalogService, hasDatabase } from "@/modules/services";

export const revalidate = 86400;

export const metadata: Metadata = {
  alternates: { canonical: "/about" },
  title: "About Hadi",
  description:
    "Hadi paints portraits, abstract, nature and calligraphy paintings by hand in oil, in Pakistan, and ships them worldwide.",
};

const FAVOURITES = [
  "portrait-with-a-sunflower",
  "allah-on-golden-parchment",
  "path-under-the-great-tree",
  "crimson-carpet-study",
] as const;

const TILTS = ["-rotate-3", "rotate-2", "-rotate-2", "rotate-3"] as const;

async function favourites(): Promise<HomeWork[]> {
  const cloud = env.CLOUDINARY_CLOUD_NAME;
  if (!hasDatabase() || !cloud) return [];
  const result = await catalogService().getBySlugs(FAVOURITES);
  return result.ok ? toHomeWorks(result.data, cloud) : [];
}

function Favourite({ work, tilt }: { work: HomeWork; tilt: string }) {
  return (
    <li>
      <Link href={work.href} className="group block">
        <div
          className={`${tilt} transition-transform duration-500 ease-[var(--ease-gallery)] group-hover:rotate-0 group-focus-visible:rotate-0 motion-reduce:transition-none`}
        >
          <FramedArtwork frame={work.frame}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={work.image.src}
              srcSet={work.image.srcSet}
              sizes="(min-width: 1024px) 22vw, 45vw"
              width={work.image.width}
              height={work.image.height}
              alt={work.image.alt}
              loading="lazy"
              decoding="async"
              style={work.image.style}
            />
          </FramedArtwork>
        </div>
        <p className="font-display mt-6 text-center text-lg md:text-xl">{work.title}</p>
        <p className="museum-label text-center">{work.label}</p>
      </Link>
    </li>
  );
}

export default async function AboutPage() {
  const works = await favourites();
  return (
    <>
      <section className="max-w-content mx-auto grid items-center gap-14 px-5 py-14 md:px-8 md:py-20 lg:grid-cols-[minmax(0,30rem)_1fr] lg:gap-20">
        <figure className="about-collage">
          <div className="about-collage__block" aria-hidden="true" />
          <div className="about-collage__photo">
            <Image
              src="/images/hadi-painting-1.webp"
              alt="Hadi at an easel, painting sunflowers in oil"
              fill
              priority
              sizes="(min-width: 1024px) 30rem, 85vw"
              className="object-cover"
            />
          </div>
          <figcaption className="museum-label text-graphite mt-5">At the easel, on a sunflower still life</figcaption>
        </figure>
        <div>
          <h1 className="text-page md:text-hero">About Hadi</h1>
          <div className="text-graphite mt-6 max-w-[56ch] space-y-5 text-lg">
            <p>
              I am Hadi, the painter behind HadiArts Gallery. Every painting here is made by hand in oil, in Pakistan,
              and shipped to buyers around the world.
            </p>
            <p>
              I paint portraits from your photos, textured abstract canvases, nature scenes and Arabic calligraphy. Each
              commission is painted to order, and you see a sketch of the composition before I start in paint.
            </p>
          </div>
          <div className="mt-10 flex flex-wrap gap-4">
            <ButtonLink href="/commission">Commission a painting</ButtonLink>
            <ButtonLink href="/gallery" variant="ghost-dark">
              See the gallery
            </ButtonLink>
          </div>
        </div>
      </section>
      {works.length > 0 ? (
        <section aria-labelledby="favourites-title" className="bg-wall py-20 md:py-24">
          <div className="max-w-content mx-auto px-5 md:px-8">
            <h2 id="favourites-title" className="text-section md:text-page">
              Four favourites
            </h2>
            <p className="text-graphite mt-3 max-w-[48ch]">One from each room of the gallery.</p>
            <ul className="mt-14 grid grid-cols-2 items-start gap-x-6 gap-y-12 md:gap-x-10 lg:grid-cols-4">
              {works.map((work, i) => (
                <Favourite key={work.slug} work={work} tilt={TILTS[i % TILTS.length]!} />
              ))}
            </ul>
          </div>
        </section>
      ) : null}
    </>
  );
}
