import { describe, expect, it } from "vitest";
import { galleryPageHref } from "@/modules/catalog/gallery-links";

describe("galleryPageHref", () => {
  it("puts the next page in the path so the page can be cached", () => {
    expect(galleryPageHref("/gallery", "eyJzIjoxfQ")).toBe("/gallery/after/eyJzIjoxfQ");
  });

  it("works for a category", () => {
    expect(galleryPageHref("/portraits", "abc_-1")).toBe("/portraits/after/abc_-1");
  });
});
