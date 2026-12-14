import { describe, expect, it } from "vitest";
import { HERO_ORDER, PORTRAIT_SLIDE, heroSlugs, toHeroSlides } from "@/modules/catalog/hero-selection";
import { makeCard } from "../fakes/fake-catalog-repository";

function card(slug: string) {
  return makeCard(1, {
    slug,
    title: slug,
    attributes: { medium: "Oil on canvas", widthCm: 90, heightCm: 120 },
    media: { cloudinaryId: `hadiarts/${slug}`, width: 900, height: 1200, alt: `${slug} alt` },
  });
}

describe("hero selection", () => {
  it("lists the 13 painting slugs Hadi chose plus the portrait", () => {
    expect(heroSlugs()).toHaveLength(13);
    expect(HERO_ORDER).toHaveLength(14);
  });

  it("follows the chosen order, skips paintings not found and keeps the portrait", () => {
    const [first, second] = heroSlugs();
    const slides = toHeroSlides([card(second!), card(first!)], "demo");
    expect(slides.map((s) => s.key)).toEqual([first, second, PORTRAIT_SLIDE.key]);
  });

  it("builds a caption, link and responsive image for a painting", () => {
    const slug = heroSlugs()[0]!;
    const [slide] = toHeroSlides([card(slug)], "demo");
    expect(slide).toMatchObject({ href: `/art/${slug}`, label: "Oil on canvas, 35 × 47 in" });
    expect(slide!.image.src).toContain("res.cloudinary.com/demo/");
    expect(slide!.image.srcSet).toContain("1200w");
  });

  it("still shows the portrait when the database has nothing", () => {
    expect(toHeroSlides([], "demo")).toEqual([PORTRAIT_SLIDE]);
  });
});
