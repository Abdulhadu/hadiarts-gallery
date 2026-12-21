import type { Metadata } from "next";
import { ClosingCta } from "@/components/home/closing-cta";
import { FeaturedWorks } from "@/components/home/featured-works";
import { Hero } from "@/components/home/hero";
import { HomeFaq } from "@/components/home/home-faq";
import { HowItWorks } from "@/components/home/how-it-works";
import { PaintingRing, type RingCategory } from "@/components/home/painting-ring";
import { ReviewsWall } from "@/components/home/reviews-wall";
import { JsonLd } from "@/components/seo/json-ld";
import { env } from "@/lib/env";
import { site } from "@/lib/site";
import { CATEGORIES, type CategorySlug } from "@/modules/catalog/categories";
import { heroSlugs, toHeroSlides } from "@/modules/catalog/hero-selection";
import { toHomeWorks } from "@/modules/catalog/home-works";
import { fiverrReviews, reviewStats, visibleReviews } from "@/modules/content/reviews";
import { organizationJsonLd } from "@/modules/seo/structured-data";
import { catalogService, hasDatabase } from "@/modules/services";

export const revalidate = 86400;

export const metadata: Metadata = { alternates: { canonical: "/" } };

async function homeData() {
  const cloud = env.CLOUDINARY_CLOUD_NAME;
  if (!hasDatabase() || !cloud) return { slides: toHeroSlides([], ""), mix: [], counts: new Map<string, number>() };
  const service = catalogService();
  const [hero, mix, counts] = await Promise.all([
    service.getBySlugs(heroSlugs()),
    service.getHomeMix(),
    service.getCategoryCounts(),
  ]);
  return {
    slides: toHeroSlides(hero.ok ? hero.data : [], cloud),
    mix: mix.ok ? toHomeWorks(mix.data, cloud) : [],
    counts: new Map(counts.ok ? counts.data.map((c) => [c.categorySlug, c.count]) : []),
  };
}

export default async function HomePage() {
  const { slides, mix, counts } = await homeData();
  const categories: RingCategory[] = (Object.keys(CATEGORIES) as CategorySlug[]).map((slug) => ({
    slug,
    name: CATEGORIES[slug].name,
    count: counts.get(slug) ?? 0,
  }));
  const ringOrder = categories.flatMap((c) => mix.filter((w) => w.category === c.slug));
  const total = [...counts.values()].reduce((sum, n) => sum + n, 0);
  return (
    <>
      <JsonLd data={organizationJsonLd(site.url, site.name, site.email)} />
      <Hero slides={slides} />
      <PaintingRing works={ringOrder} categories={categories} />
      <FeaturedWorks works={mix} total={total} />
      <HowItWorks />
      <ReviewsWall
        reviews={visibleReviews(fiverrReviews.reviews)}
        stats={reviewStats(fiverrReviews.reviews)}
        profileUrl={fiverrReviews.profileUrl}
        cloudName={env.CLOUDINARY_CLOUD_NAME}
      />
      <HomeFaq />
      <ClosingCta />
    </>
  );
}
