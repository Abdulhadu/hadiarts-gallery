import type { CSSProperties } from "react";
import type { ProductCard } from "./catalog-types";
import { sizeLabel, toHomeWorks } from "./home-works";

export type HeroSlide = {
  key: string;
  title: string;
  label: string;
  href: string;
  image: { src: string; srcSet?: string; width: number; height: number; alt: string; style?: CSSProperties };
};

const PORTRAIT = "portrait-with-a-sunflower";

export const PORTRAIT_SLIDE: HeroSlide = {
  key: PORTRAIT,
  title: "Portrait with a sunflower",
  label: `Oil on canvas, ${sizeLabel({ widthCm: 80, heightCm: 110 })}`,
  href: "/portraits",
  image: {
    src: "/images/category-portraits.webp",
    width: 878,
    height: 1200,
    alt: "Oil portrait of a woman holding a sunflower",
  },
};

export const HERO_ORDER: readonly string[] = [
  "allah-on-golden-parchment",
  "autumn-woodland-path",
  "ember-falls",
  PORTRAIT,
  "the-dua-of-yunus",
  "village-road-at-sunset",
  "midnight-carpet-corner",
  "muhammad-on-golden-parchment",
  "sunlit-country-road",
  "crimson-carpet-study",
  "bismillah-in-gold-and-turquoise",
  "path-under-the-great-tree",
  "moments-of-eternity",
  "palomino-on-the-beach",
];

export function heroSlugs(): string[] {
  return [...HERO_ORDER];
}

export function toHeroSlides(cards: readonly ProductCard[], cloudName: string): HeroSlide[] {
  const works = new Map(toHomeWorks(cards, cloudName).map((work) => [work.slug, work]));
  return HERO_ORDER.flatMap((key): HeroSlide[] => {
    const work = works.get(key);
    if (!work) return key === PORTRAIT ? [PORTRAIT_SLIDE] : [];
    return [{ key, title: work.title, label: work.label, href: work.href, image: work.image }];
  });
}
