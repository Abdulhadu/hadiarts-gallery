import type { GalleryLayout } from "@/db/schema/content";
import type { CatalogReader, ProductCard } from "@/modules/catalog/catalog-types";
import { CATEGORIES } from "@/modules/catalog/categories";
import { dimensionsLabel, frameFor, priceLabel } from "@/modules/catalog/display";
import type { GalleryInput, InputPainting } from "./layout";

export const MAX_PAINTINGS = 300;
const PAGE = 60;
const FEATURED = 6;
const TEXTURE_WIDTH = 1024;
const SHARP_WIDTH = 2048;

async function allPublished(reader: CatalogReader): Promise<ProductCard[]> {
  const cards: ProductCard[] = [];
  let after: { sortOrder: number; id: string } | undefined;
  while (cards.length < MAX_PAINTINGS) {
    const page = await reader.listPublished({ typeKey: "painting", after, limit: PAGE });
    cards.push(...page);
    const last = page.at(-1);
    if (page.length < PAGE || !last) break;
    after = { sortOrder: last.sortOrder, id: last.id };
  }
  return cards.slice(0, MAX_PAINTINGS);
}

function sizeCm(attributes: Record<string, unknown>, key: "widthCm" | "heightCm"): number | null {
  const value = attributes[key];
  return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : null;
}

function textureUrl(cloudName: string, publicId: string, width: number): string {
  return `https://res.cloudinary.com/${cloudName}/image/upload/c_limit,w_${width},q_auto,f_jpg/${publicId}`;
}

function toPainting(card: ProductCard, cloudName: string): InputPainting | null {
  if (!card.media) return null;
  return {
    id: card.id,
    slug: card.slug,
    title: card.title,
    widthCm: sizeCm(card.attributes, "widthCm"),
    heightCm: sizeCm(card.attributes, "heightCm"),
    imageWidth: card.media.width,
    imageHeight: card.media.height,
    imageUrl: textureUrl(cloudName, card.media.cloudinaryId, TEXTURE_WIDTH),
    imageUrlSharp: textureUrl(cloudName, card.media.cloudinaryId, SHARP_WIDTH),
    href: `/art/${card.slug}`,
    label: dimensionsLabel(card.attributes) ?? "Oil on canvas",
    price: priceLabel(card.priceCents, card.currency),
    frame: frameFor(card.attributes),
  };
}

function byLayout(cards: ProductCard[], order: string[]): ProductCard[] {
  const rank = new Map(order.map((id, i) => [id, i]));
  return cards
    .map((card, i) => ({ card, key: rank.get(card.id) ?? order.length + i }))
    .sort((a, b) => a.key - b.key)
    .map((x) => x.card);
}

export async function collectGalleryInput(
  reader: CatalogReader,
  cloudName: string,
  layout: GalleryLayout | null,
): Promise<GalleryInput> {
  const all = await allPublished(reader);
  const byId = new Map(all.map((c) => [c.id, c]));
  const featuredCards = layout
    ? layout.featured.flatMap((id) => byId.get(id) ?? [])
    : await reader.listFeatured(FEATURED);
  const featured = featuredCards.flatMap((c) => toPainting(c, cloudName) ?? []);
  const featuredIds = new Set(featured.map((p) => p.id));
  const order = layout ? layout.wings.flatMap((w) => w.productIds) : [];
  const wings = Object.entries(CATEGORIES).map(([slug, category]) => ({
    slug,
    title: category.name,
    paintings: byLayout(
      all.filter((c) => c.categorySlug === slug && !featuredIds.has(c.id)),
      order,
    ).flatMap((c) => toPainting(c, cloudName) ?? []),
  }));
  return { featured, wings };
}
