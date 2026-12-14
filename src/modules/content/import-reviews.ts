import type { Review, ReviewFile } from "./reviews";

const FIVERR_HOST = "fiverr-res.cloudinary.com";

export type ReviewPhotoDeps = {
  download(url: string): Promise<Uint8Array>;
  upload(bytes: Uint8Array, publicId: string): Promise<{ publicId: string; width: number; height: number }>;
};

function checkSource(url: string): string {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || parsed.hostname !== FIVERR_HOST) {
    throw new Error(`Review photo ${url} is not a Fiverr image`);
  }
  return parsed.toString();
}

async function withPhoto(review: Review, deps: ReviewPhotoDeps): Promise<Review> {
  if (!review.photoSource || review.photo || review.hiddenPhotoReason) return review;
  const bytes = await deps.download(checkSource(review.photoSource));
  const photo = await deps.upload(bytes, `review-${review.id}`);
  return { ...review, photo };
}

export async function importReviewPhotos(file: ReviewFile, deps: ReviewPhotoDeps): Promise<ReviewFile> {
  const reviews: Review[] = [];
  for (const review of file.reviews) reviews.push(await withPhoto(review, deps));
  return { ...file, reviews };
}
