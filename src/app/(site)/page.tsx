import { CategoryTiles } from "@/components/home/category-tiles";
import { ClosingCta } from "@/components/home/closing-cta";
import { FeaturedWorks } from "@/components/home/featured-works";
import { Hero } from "@/components/home/hero";
import { HowItWorks } from "@/components/home/how-it-works";
import { ReviewsStrip, type HomeReview } from "@/components/home/reviews-strip";

const approvedReviews: readonly HomeReview[] = [];

export default function HomePage() {
  return (
    <>
      <Hero />
      <CategoryTiles />
      <FeaturedWorks />
      <HowItWorks />
      <ReviewsStrip reviews={approvedReviews} />
      <ClosingCta />
    </>
  );
}
