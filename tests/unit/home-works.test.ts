import { describe, expect, it } from "vitest";
import { sizeLabel, toHomeWorks } from "@/modules/catalog/home-works";
import { makeCard } from "../fakes/fake-catalog-repository";

describe("sizeLabel", () => {
  it("shows centimetres as rounded inches for US buyers", () => {
    expect(sizeLabel({ widthCm: 61, heightCm: 91.4 })).toBe("24 × 36 in");
  });

  it("returns null when the size is missing", () => {
    expect(sizeLabel({ medium: "Oil" })).toBeNull();
  });
});

describe("toHomeWorks", () => {
  const media = { cloudinaryId: "hadiarts/paintings/a", width: 900, height: 1400, alt: "A painting" };

  it("keeps only paintings that have a photo, in their real shape", () => {
    const works = toHomeWorks(
      [
        makeCard(1, {
          media,
          title: "With photo",
          attributes: { medium: "Oil on canvas", widthCm: 61, heightCm: 91.4 },
        }),
        makeCard(2, { media: null, title: "No photo" }),
      ],
      "demo",
    );
    expect(works).toHaveLength(1);
    expect(works[0]).toMatchObject({
      title: "With photo",
      href: "/art/painting-1",
      label: "Oil on canvas, 24 × 36 in",
      image: { width: 900, height: 1400, alt: "A painting" },
    });
    expect(works[0]?.image.src).toContain("w_800");
    expect(works[0]?.image.srcSet).toContain("480w");
  });
});
