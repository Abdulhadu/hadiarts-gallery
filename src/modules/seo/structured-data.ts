import { CATEGORIES } from "@/modules/catalog/categories";

export const STATIC_PATHS = [
  "/",
  "/gallery",
  "/virtual-gallery",
  "/commission",
  "/pricing",
  "/about",
  "/faq",
  "/contact",
  "/policies/shipping",
  "/policies/refunds",
  "/policies/privacy",
  "/policies/terms",
] as const;

export function absolute(base: string, path: string): string {
  return `${base.replace(/\/+$/, "")}${path.startsWith("/") ? path : `/${path}`}`;
}

type PaintingInput = {
  slug: string;
  title: string;
  summary: string | null;
  categoryName: string;
  availability: "available" | "sold" | "commission_sample" | "made_to_order";
  priceCents: number | null;
  currency: string;
  attributes: Record<string, unknown>;
};

const AVAILABILITY = {
  available: "https://schema.org/InStock",
  sold: "https://schema.org/SoldOut",
  commission_sample: "https://schema.org/PreOrder",
  made_to_order: "https://schema.org/PreOrder",
} as const;

function centimetres(value: unknown) {
  return typeof value === "number" && value > 0 ? { "@type": "Distance", name: `${value} cm` } : undefined;
}

export function paintingJsonLd(base: string, p: PaintingInput, image: string | null) {
  const url = absolute(base, `/art/${p.slug}`);
  const medium = typeof p.attributes.medium === "string" ? p.attributes.medium : undefined;
  return {
    "@context": "https://schema.org",
    "@type": "VisualArtwork",
    name: p.title,
    url,
    description: p.summary ?? undefined,
    image: image ?? undefined,
    artform: "Painting",
    genre: p.categoryName,
    artMedium: medium,
    width: centimetres(p.attributes.widthCm),
    height: centimetres(p.attributes.heightCm),
    offers:
      p.priceCents === null
        ? undefined
        : {
            "@type": "Offer",
            price: (p.priceCents / 100).toFixed(2),
            priceCurrency: p.currency,
            availability: AVAILABILITY[p.availability],
            url,
          },
  };
}

export function faqJsonLd(items: readonly { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({
      "@type": "Question",
      name: i.question,
      acceptedAnswer: { "@type": "Answer", text: i.answer },
    })),
  };
}

export function breadcrumbJsonLd(base: string, trail: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: trail.map((t, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: t.name,
      item: absolute(base, t.path),
    })),
  };
}

export function organizationJsonLd(base: string, name: string, email: string) {
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    name,
    url: absolute(base, "/"),
    email,
    logo: absolute(base, "/icon.png"),
  };
}

export function jsonLdScript(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c").replace(/>/g, "\\u003e").replace(/&/g, "\\u0026");
}

export function sharingImage(cloudName: string, publicId: string): string {
  return `https://res.cloudinary.com/${cloudName}/image/upload/c_fill,g_auto,w_1200,h_630,q_auto,f_jpg/${publicId}`;
}

export type SitemapEntry = { url: string; lastModified: Date };

export function sitemapEntries(
  base: string,
  paintings: { slug: string; updatedAt: Date }[],
  now: Date,
): SitemapEntry[] {
  const fixed = [...STATIC_PATHS, ...Object.keys(CATEGORIES).map((slug) => `/${slug}`)];
  return [
    ...fixed.map((path) => ({ url: absolute(base, path), lastModified: now })),
    ...paintings.map((p) => ({ url: absolute(base, `/art/${p.slug}`), lastModified: p.updatedAt })),
  ];
}
