import { imageUrl, previewStyle, previewUrl, type PreviewStyle } from "@/lib/cloudinary";
import { formatMoney } from "@/lib/money";
import type { CardMedia, ProductCard } from "./catalog-types";

const CM_PER_INCH = 2.54;
const WIDTHS = [480, 800, 1200, 1600] as const;

export type FrameStyle = "gold" | "black" | "walnut";

export function frameFor(attributes: Record<string, unknown>): FrameStyle {
  return attributes.frame === "gold" || attributes.frame === "black" ? attributes.frame : "walnut";
}

export type ResponsiveImage = {
  src: string;
  srcSet: string;
  width: number;
  height: number;
  alt: string;
  style: PreviewStyle;
};

export type GalleryCard = {
  slug: string;
  href: string;
  title: string;
  label: string;
  price: string;
  frame: FrameStyle;
  image: ResponsiveImage | null;
};

export function dimensionsLabel(attributes: Record<string, unknown>): string | null {
  const { widthCm, heightCm } = attributes;
  if (typeof widthCm !== "number" || typeof heightCm !== "number") return null;
  const w = Math.round(widthCm / CM_PER_INCH);
  const h = Math.round(heightCm / CM_PER_INCH);
  return `${w} × ${h} in (${widthCm} × ${heightCm} cm)`;
}

export function priceLabel(cents: number | null, currency: string): string {
  return cents === null ? "Price on request" : formatMoney(cents, currency);
}

export function responsiveImage(cloudName: string, media: CardMedia, maxWidth = 1600): ResponsiveImage {
  const widths = WIDTHS.filter((w) => w <= maxWidth);
  return {
    src: imageUrl(cloudName, media.cloudinaryId, Math.min(800, maxWidth)),
    srcSet: widths.map((w) => `${imageUrl(cloudName, media.cloudinaryId, w)} ${w}w`).join(", "),
    width: media.width,
    height: media.height,
    alt: media.alt,
    style: previewStyle(previewUrl(cloudName, media.cloudinaryId)),
  };
}

export function paintingLabel(attributes: Record<string, unknown>): string {
  const medium = typeof attributes.medium === "string" ? attributes.medium : null;
  return [medium, dimensionsLabel(attributes)].filter(Boolean).join(", ");
}

export function galleryCards(cards: readonly ProductCard[], cloudName: string): GalleryCard[] {
  return cards.map((card) => ({
    slug: card.slug,
    href: `/art/${card.slug}`,
    title: card.title,
    label: paintingLabel(card.attributes),
    price: priceLabel(card.priceCents, card.currency),
    frame: frameFor(card.attributes),
    image: card.media ? responsiveImage(cloudName, card.media) : null,
  }));
}
