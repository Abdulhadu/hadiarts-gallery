import { describe, expect, it } from "vitest";
import { fiverrReviews, parseReviewFile, reviewStats, shownPhoto, visibleReviews } from "@/modules/content/reviews";

describe("Fiverr reviews", () => {
  it("parses all 53 reviews from the export", () => {
    expect(fiverrReviews.reviews).toHaveLength(53);
  });

  it("counts and averages every review, low ones included", () => {
    const stats = reviewStats(fiverrReviews.reviews);
    expect(stats.count).toBe(53);
    expect(stats.average).toBe(4.8);
  });

  it("shows only reviews of 4 stars and up, newest first", () => {
    const shown = visibleReviews(fiverrReviews.reviews);
    expect(shown.every((r) => r.stars >= 4)).toBe(true);
    expect(shown.map((r) => r.stars)).not.toContain(3.7);
    expect(shown).toHaveLength(48);
    expect(shown[0]!.date >= shown.at(-1)!.date).toBe(true);
  });

  it("rejects a review without text", () => {
    expect(() =>
      parseReviewFile({
        source: "Fiverr",
        profileUrl: "https://x.test",
        gigUrl: "https://x.test",
        reviews: [{ id: 1 }],
      }),
    ).toThrow();
  });

  it("never shows a photo that was hidden, such as a portrait without a listing", () => {
    const hidden = fiverrReviews.reviews.find((r) => r.id === 49)!;
    expect(hidden.photo).not.toBeNull();
    expect(shownPhoto(hidden)).toBeNull();
    expect(shownPhoto(fiverrReviews.reviews.find((r) => r.id === 1)!)).not.toBeNull();
  });
});
