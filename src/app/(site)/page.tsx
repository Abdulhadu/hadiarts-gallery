import type { Metadata } from "next";
import { CategoryTiles } from "@/components/home/category-tiles";
import { JsonLd } from "@/components/seo/json-ld";
import { site } from "@/lib/site";
import { organizationJsonLd } from "@/modules/seo/structured-data";
import { ClosingCta } from "@/components/home/closing-cta";
import { FeaturedWorks } from "@/components/home/featured-works";
import { Hero } from "@/components/home/hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { ReviewsStrip, type HomeReview } from "@/components/home/reviews-strip";
import { env } from "@/lib/env";
import { toHomeWorks, type HomeWork } from "@/modules/catalog/home-works";
import { catalogService, hasDatabase } from "@/modules/services";

export const revalidate = 3600;

export const metadata: Metadata = { alternates: { canonical: "/" } };

const approvedReviews: readonly HomeReview[] = [];

async function featured(): Promise<HomeWork[]> {
  if (!hasDatabase() || !env.CLOUDINARY_CLOUD_NAME) return [];
  const result = await catalogService().getFeatured();
  return result.ok ? toHomeWorks(result.data, env.CLOUDINARY_CLOUD_NAME) : [];
}

export default async function HomePage() {
  const works = await featured();
  return (
    <>
      <JsonLd data={organizationJsonLd(site.url, site.name, site.email)} />
      <Hero />
      <CategoryTiles />
      <FeaturedWorks works={works} />
      <HowItWorks />
      <ReviewsStrip reviews={approvedReviews} />
      <ClosingCta />
    </>
  );
}
