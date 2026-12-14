import { describe, expect, it } from "vitest";
import { importReviewPhotos } from "@/modules/content/import-reviews";
import type { ReviewFile } from "@/modules/content/reviews";

const base = {
  username: "u",
  country: "United States",
  stars: 5,
  text: "Great",
  date: "2026-01-01",
  repeatClient: false,
};
const src = "https://fiverr-res.cloudinary.com/image/upload/v1/attachments/delivery/asset/a/b.jpg";

function file(reviews: ReviewFile["reviews"]): ReviewFile {
  return { source: "Fiverr", profileUrl: "https://www.fiverr.com/x", gigUrl: "https://www.fiverr.com/x/y", reviews };
}

describe("importReviewPhotos", () => {
  it("uploads each new photo once and records its size", async () => {
    const uploaded: string[] = [];
    const input = file([
      { ...base, id: 1, photoSource: src, photo: null },
      { ...base, id: 2, photoSource: null, photo: null },
      { ...base, id: 3, photoSource: src, photo: { publicId: "keep", width: 1, height: 1 } },
    ]);
    const result = await importReviewPhotos(input, {
      download: async () => new Uint8Array([1, 2]),
      upload: async (_bytes, publicId) => {
        uploaded.push(publicId);
        return { publicId: `hadiarts/paintings/${publicId}`, width: 600, height: 800 };
      },
    });
    expect(uploaded).toEqual(["review-1"]);
    expect(result.reviews[0]!.photo).toEqual({ publicId: "hadiarts/paintings/review-1", width: 600, height: 800 });
    expect(result.reviews[1]!.photo).toBeNull();
    expect(result.reviews[2]!.photo?.publicId).toBe("keep");
  });

  it("refuses photos that are not on Fiverr's image host", async () => {
    const input = file([{ ...base, id: 1, photoSource: "https://evil.test/a.jpg", photo: null }]);
    await expect(
      importReviewPhotos(input, {
        download: async () => new Uint8Array(),
        upload: async () => ({ publicId: "x", width: 1, height: 1 }),
      }),
    ).rejects.toThrow("not a Fiverr image");
  });
});
