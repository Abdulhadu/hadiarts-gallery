import { imageUrl, previewStyle, previewUrl, type PreviewStyle } from "@/lib/cloudinary";
import type { ProductCard } from "./catalog-types";
import { frameFor, type FrameStyle } from "./display";

const CM_PER_INCH = 2.54;
const WIDTHS = [480, 800, 1200] as const;

export type HomeWork = {
  slug: string;
  href: string;
  category: string;
  title: string;
  label: string;
  frame: FrameStyle;
  image: { src: string; srcSet: string; width: number; height: number; alt: string; style: PreviewStyle };
};

export function sizeLabel(attributes: Record<string, unknown>): string | null {
  const { widthCm, heightCm } = attributes;
  if (typeof widthCm !== "number" || typeof heightCm !== "number") return null;
  return `${Math.round(widthCm / CM_PER_INCH)} × ${Math.round(heightCm / CM_PER_INCH)} in`;
}

export function toHomeWorks(cards: readonly ProductCard[], cloudName: string): HomeWork[] {
  return cards.flatMap((card) => {
    if (!card.media) return [];
    const { cloudinaryId, width, height, alt } = card.media;
    const medium = typeof card.attributes.medium === "string" ? card.attributes.medium : null;
    const label = [medium, sizeLabel(card.attributes)].filter(Boolean).join(", ");
    return [
      {
        slug: card.slug,
        href: `/art/${card.slug}`,
        category: card.categorySlug,
        title: card.title,
        label,
        frame: frameFor(card.attributes),
        image: {
          src: imageUrl(cloudName, cloudinaryId, 800),
          srcSet: WIDTHS.map((w) => `${imageUrl(cloudName, cloudinaryId, w)} ${w}w`).join(", "),
          width,
          height,
          alt,
          style: previewStyle(previewUrl(cloudName, cloudinaryId)),
        },
      },
    ];
  });
}
