import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { FramedArtwork } from "@/components/art/framed-artwork";
import { ButtonLink } from "@/components/ui/button-link";
import { imageUrl } from "@/lib/cloudinary";
import { env } from "@/lib/env";
import { site } from "@/lib/site";
import { whatsappLink } from "@/lib/whatsapp";
import { dimensionsLabel, frameFor, priceLabel, responsiveImage } from "@/modules/catalog/display";
import { catalogService, hasDatabase } from "@/modules/services";

export const revalidate = 3600;

export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

const AVAILABILITY = {
  available: "Available",
  sold: "Sold",
  commission_sample: "Commission sample: a similar painting can be made for you",
  made_to_order: "Made to order",
} as const;

const load = cache(async (slug: string) => {
  if (!hasDatabase() || !env.CLOUDINARY_CLOUD_NAME) return null;
  const result = await catalogService().getProduct(slug);
  return result.ok ? { painting: result.data, cloud: env.CLOUDINARY_CLOUD_NAME } : null;
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const data = await load((await params).slug);
  if (!data) return {};
  const { painting, cloud } = data;
  const main = painting.media[0];
  return {
    title: painting.title,
    description: painting.summary ?? undefined,
    openGraph: {
      title: painting.title,
      description: painting.summary ?? undefined,
      images: main ? [{ url: imageUrl(cloud, main.cloudinaryId, 1200), width: main.width, height: main.height }] : [],
    },
  };
}

export default async function PaintingPage({ params }: Props) {
  const { slug } = await params;
  const data = await load(slug);
  if (!data) notFound();
  const { painting, cloud } = data;
  const [main, ...rest] = painting.media;
  const medium = typeof painting.attributes.medium === "string" ? painting.attributes.medium : null;
  const size = dimensionsLabel(painting.attributes);
  const enquiry = whatsappLink(
    site.whatsappNumber,
    `Hello, I'm interested in the painting "${painting.title}" (${site.url}/art/${painting.slug}).`,
  );

  return (
    <article className="max-w-content mx-auto px-5 py-14 md:px-8">
      <div className="grid gap-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-16">
        <div>
          {main ? (
            <a
              href={imageUrl(cloud, main.cloudinaryId, 2400)}
              target="_blank"
              rel="noopener"
              className="mx-auto block w-fit max-w-full"
            >
              <FramedArtwork frame={frameFor(painting.attributes)} size="feature">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  {...responsiveImage(cloud, main)}
                  alt={main.alt}
                  sizes="(min-width: 1024px) 55vw, 90vw"
                  fetchPriority="high"
                  className="max-h-[72svh] !w-auto max-w-full"
                />
              </FramedArtwork>
            </a>
          ) : (
            <div className="bg-wall text-graphite flex aspect-[4/5] items-center justify-center">Photo coming soon</div>
          )}
          {rest.length ? (
            <ul className="mt-6 flex flex-wrap gap-4">
              {rest.map((photo) => (
                <li key={photo.cloudinaryId}>
                  <a href={imageUrl(cloud, photo.cloudinaryId, 2400)} target="_blank" rel="noopener">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      {...responsiveImage(cloud, photo, 480)}
                      alt={photo.alt}
                      sizes="160px"
                      loading="lazy"
                      className="h-32 w-auto object-contain"
                    />
                  </a>
                </li>
              ))}
            </ul>
          ) : null}
          {main ? <p className="text-graphite mt-3 text-sm">Select a photo to open it full size.</p> : null}
        </div>

        <div>
          <h1 className="text-page md:text-hero">{painting.title}</h1>
          {painting.summary ? <p className="text-graphite mt-4">{painting.summary}</p> : null}
          <dl className="border-charcoal/12 mt-8 space-y-3 border-t pt-6 text-sm">
            {medium ? <Row term="Medium" value={medium} /> : null}
            {size ? <Row term="Size" value={size} /> : null}
            <Row term="Category" value={painting.categoryName} />
            <Row term="Price" value={priceLabel(painting.priceCents, painting.currency)} />
            <Row term="Availability" value={AVAILABILITY[painting.availability]} />
          </dl>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href={enquiry} target="_blank" rel="noopener noreferrer">
              Ask about this painting
            </ButtonLink>
            <ButtonLink href="/commission" variant="ghost-dark">
              Commission a similar painting
            </ButtonLink>
          </div>
          <p className="text-graphite mt-4 text-sm">Shipped worldwide by DHL Express with tracking.</p>
        </div>
      </div>

      {painting.story ? (
        <section aria-labelledby="story-title" className="mt-20 max-w-[68ch]">
          <h2 id="story-title" className="text-section">
            The story
          </h2>
          {painting.story.split(/\n\s*\n/).map((paragraph, i) => (
            <p key={i} className="mt-4">
              {paragraph}
            </p>
          ))}
        </section>
      ) : null}
    </article>
  );
}

function Row({ term, value }: { term: string; value: string }) {
  return (
    <div className="grid grid-cols-[8rem_1fr] gap-4">
      <dt className="text-graphite">{term}</dt>
      <dd>{value}</dd>
    </div>
  );
}
