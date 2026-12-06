export type HomeReview = { id: string; name: string; country: string | null; body: string };

export function ReviewsStrip({ reviews }: { reviews: readonly HomeReview[] }) {
  if (reviews.length === 0) return null;
  return (
    <section aria-labelledby="reviews-title" className="bg-canvas py-24">
      <div className="max-w-content mx-auto px-5 md:px-8">
        <h2 id="reviews-title" className="text-section md:text-page">
          From buyers
        </h2>
        <ul className="mt-12 grid gap-10 md:grid-cols-3">
          {reviews.slice(0, 3).map((review) => (
            <li key={review.id}>
              <blockquote className="font-display text-2xl leading-snug">{review.body}</blockquote>
              <p className="text-graphite mt-4">
                {review.name}
                {review.country ? `, ${review.country}` : ""}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
