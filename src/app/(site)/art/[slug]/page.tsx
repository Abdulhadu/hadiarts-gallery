import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { BeforeAfter } from "@/components/art/before-after";
import { PaintingPhotos } from "@/components/art/painting-photos";
import { RelatedPaintings } from "@/components/art/related-paintings";
import { RoomPreview } from "@/components/art/room-preview";
import { ButtonLink } from "@/components/ui/button-link";
import { imageUrl, previewStyle, previewUrl } from "@/lib/cloudinary";
import { env } from "@/lib/env";
import { site } from "@/lib/site";
import { whatsappLink } from "@/lib/whatsapp";
import { JsonLd } from "@/components/seo/json-ld";
import { breadcrumbJsonLd, paintingJsonLd, sharingImage } from "@/modules/seo/structured-data";
import { dimensionsLabel, frameFor, galleryCards, priceLabel, responsiveImage } from "@/modules/catalog/display";
import { catalogService, hasDatabase } from "@/modules/services";

export const revalidate = 86400;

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
  const main = painting.media.find((m) => m.kind !== "reference");
  const medium = typeof painting.attributes.medium === "string" ? painting.attributes.medium : "Painting";
  const description =
    painting.summary ?? `${painting.title}. ${medium}, hand-painted by Hadi. ${painting.categoryName}.`;
  return {
    title: painting.title,
    description,
    alternates: { canonical: `/art/${painting.slug}` },
    openGraph: {
      title: painting.title,
      description,
      url: `/art/${painting.slug}`,
      images: main
        ? [{ url: sharingImage(cloud, main.cloudinaryId), width: 1200, height: 630, alt: painting.title }]
        : [],
    },
  };
}

export default async function PaintingPage({ params }: Props) {
  const { slug } = await params;
  const data = await load(slug);
  if (!data) notFound();
  const { painting, cloud } = data;
  const photos = painting.media.filter((m) => m.kind !== "reference");
  const client = painting.media.find((m) => m.kind === "reference");
  const main = photos[0];
  const frame = frameFor(painting.attributes);
  const related = await catalogService().getRelated(painting.id, painting.categorySlug);
  const medium = typeof painting.attributes.medium === "string" ? painting.attributes.medium : null;
  const size = dimensionsLabel(painting.attributes);
  const enquiry = whatsappLink(
    site.whatsappNumber,
    `Hello, I'm interested in the painting "${painting.title}" (${site.url}/art/${painting.slug}).`,
  );

  return (
    <article className="max-w-content mx-auto px-5 py-14 md:px-8">
      <JsonLd
        data={[
          paintingJsonLd(site.url, painting, main ? sharingImage(cloud, main.cloudinaryId) : null),
          breadcrumbJsonLd(site.url, [
            { name: "Home", path: "/" },
            { name: painting.categoryName, path: `/${painting.categorySlug}` },
            { name: painting.title, path: `/art/${painting.slug}` },
          ]),
        ]}
      />
      <div className="grid gap-12 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-16">
        <PaintingPhotos
          frame={frame}
          photos={photos.map((photo) => ({
            image: responsiveImage(cloud, photo),
            full: imageUrl(cloud, photo.cloudinaryId, 2400),
          }))}
        />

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
            <ButtonLink
              href={enquiry}
              target="_blank"
              rel="noopener noreferrer"
              data-event="whatsapp_clicked"
              data-source="painting"
            >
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

      {client && main ? (
        <section aria-labelledby="before-after-title" className="mt-24 max-w-[640px]">
          <h2 id="before-after-title" className="text-section">
            From photo to painting
          </h2>
          <div className="mt-8">
            <BeforeAfter
              title={painting.title}
              before={responsiveImage(cloud, client, 1200)}
              after={responsiveImage(cloud, main, 1200)}
            />
          </div>
        </section>
      ) : null}

      {main ? (
        <RoomPreview
          attributes={painting.attributes}
          frame={frame}
          image={{
            src: imageUrl(cloud, main.cloudinaryId, 800),
            alt: "",
            width: main.width,
            height: main.height,
            style: previewStyle(previewUrl(cloud, main.cloudinaryId)),
          }}
        />
      ) : null}

      <RelatedPaintings cards={related.ok ? galleryCards(related.data, cloud) : []} />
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
