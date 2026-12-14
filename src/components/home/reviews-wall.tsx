import { imageUrl, previewStyle, previewUrl } from "@/lib/cloudinary";
import { shownPhoto, type Review } from "@/modules/content/reviews";
import { ReviewsScroller } from "./reviews-scroller";
import { Stars } from "./stars";

const LONG = 200;
const month = new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

function Quote({ text }: { text: string }) {
  if (text.length <= LONG) return <p className="review-quote">{text}</p>;
  return (
    <details className="group">
      <summary className="cursor-pointer list-none">
        <span className="review-quote block group-open:hidden">{`${text.slice(0, LONG).trimEnd()}...`}</span>
        <span className="text-sienna mt-2 inline-block text-sm underline underline-offset-4 group-open:hidden">
          Read the full review
        </span>
      </summary>
      <p className="review-quote">{text}</p>
    </details>
  );
}

function Label({ review }: { review: Review }) {
  return (
    <div className="review-label">
      <Stars value={review.stars} />
      <Quote text={review.text} />
      <p className="text-graphite mt-4 text-sm">
        <span className="text-charcoal font-medium">{review.username}</span>, {review.country}
      </p>
      <p className="text-graphite text-sm">
        {month.format(new Date(`${review.date}T00:00:00Z`))}
        {review.repeatClient ? ", repeat buyer" : ""}
      </p>
    </div>
  );
}

function Photo({ review, cloudName }: { review: Review; cloudName: string | undefined }) {
  const photo = shownPhoto(review);
  if (!photo || !cloudName) {
    return (
      <div className="review-photo" aria-hidden="true">
        <div className="review-letter">
          <span className="review-letter__mark">&ldquo;</span>
          <span className="review-letter__line" />
          <span className="review-letter__line" />
          <span className="review-letter__line review-letter__line--short" />
        </div>
      </div>
    );
  }
  const { publicId, width, height } = photo;
  return (
    <div className="review-photo">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={imageUrl(cloudName, publicId, 600)}
        srcSet={[400, 600, 900].map((w) => `${imageUrl(cloudName, publicId, w)} ${w}w`).join(", ")}
        sizes="18rem"
        width={width}
        height={height}
        alt={`Painting delivered to ${review.username}`}
        style={previewStyle(previewUrl(cloudName, publicId))}
        loading="lazy"
        decoding="async"
      />
    </div>
  );
}

type Props = {
  reviews: readonly Review[];
  stats: { count: number; average: number };
  profileUrl: string;
  cloudName: string | undefined;
};

export function ReviewsWall({ reviews, stats, profileUrl, cloudName }: Props) {
  if (reviews.length === 0) return null;
  return (
    <section aria-labelledby="reviews-title" className="review-wall overflow-hidden py-20 md:py-24">
      <div className="max-w-content mx-auto px-5 md:px-8">
        <div className="flex flex-wrap items-end justify-between gap-8">
          <div>
            <h2 id="reviews-title" className="text-section md:text-page">
              From people who own one
            </h2>
            <p className="text-graphite mt-3 max-w-[46ch]">
              Reviews left on Fiverr after delivery, with the painting where the buyer shared it.
            </p>
          </div>
          <a href={profileUrl} target="_blank" rel="noopener noreferrer" className="review-score group">
            <span className="font-display text-5xl leading-none tabular-nums">{stats.average.toFixed(1)}</span>
            <span>
              <Stars value={stats.average} />
              <span className="text-graphite group-hover:text-sienna block text-sm underline-offset-4 group-hover:underline">
                Average of {stats.count} reviews on Fiverr
              </span>
            </span>
          </a>
        </div>
      </div>
      <ReviewsScroller>
        {reviews.map((review) => (
          <li
            key={review.id}
            className={shownPhoto(review) && cloudName ? "review-piece" : "review-piece review-piece--note"}
          >
            <Photo review={review} cloudName={cloudName} />
            <Label review={review} />
          </li>
        ))}
      </ReviewsScroller>
    </section>
  );
}
