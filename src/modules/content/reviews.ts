import file from "../../../content/reviews/fiverr.json";
import { z } from "@/lib/zod";

const photoSchema = z.object({
  publicId: z.string().min(1),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

const reviewSchema = z.object({
  id: z.number().int().positive(),
  username: z.string().min(1).max(80),
  country: z.string().min(2).max(60),
  stars: z.number().min(1).max(5),
  text: z.string().min(1).max(2000),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  repeatClient: z.boolean(),
  photoSource: z.string().url().nullable(),
  photo: photoSchema.nullable(),
  hiddenPhotoReason: z.string().min(1).optional(),
});

const fileSchema = z.object({
  source: z.literal("Fiverr"),
  profileUrl: z.string().url(),
  gigUrl: z.string().url(),
  reviews: z.array(reviewSchema),
});

export type Review = z.infer<typeof reviewSchema>;
export type ReviewFile = z.infer<typeof fileSchema>;

export const SHOWN_MIN_STARS = 4;

export function parseReviewFile(input: unknown): ReviewFile {
  return fileSchema.parse(input);
}

export const fiverrReviews: ReviewFile = parseReviewFile(file);

export function reviewStats(reviews: readonly Review[]): { count: number; average: number } {
  if (reviews.length === 0) return { count: 0, average: 0 };
  const total = reviews.reduce((sum, review) => sum + review.stars, 0);
  return { count: reviews.length, average: Math.round((total / reviews.length) * 10) / 10 };
}

export function shownPhoto(review: Review): Review["photo"] {
  return review.hiddenPhotoReason ? null : review.photo;
}

export function visibleReviews(reviews: readonly Review[]): Review[] {
  return reviews
    .filter((review) => review.stars >= SHOWN_MIN_STARS)
    .toSorted((a, b) => b.date.localeCompare(a.date) || a.id - b.id);
}
