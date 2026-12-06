import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parsePaintingFilename } from "@/modules/catalog/painting-filename";
import { productInput } from "@/modules/catalog/product-input";

type Entry = { file: string; slug: string; title: string; summary: string; story: string; alt: string };
const manifest = JSON.parse(readFileSync("content/paintings/manifest.json", "utf8")) as Entry[];

describe("content/paintings/manifest.json", () => {
  it("has unique, clean slugs", () => {
    const slugs = manifest.map((e) => e.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
  });

  it("fits the product rules (title length, summary under 300 characters)", () => {
    for (const e of manifest) {
      const parsed = productInput.safeParse({
        typeKey: "painting",
        categoryId: "11111111-1111-4111-8111-111111111111",
        title: e.title,
        summary: e.summary,
        story: e.story,
        attributes: {},
      });
      expect(parsed.success, e.file).toBe(true);
      expect(e.alt.length, e.file).toBeGreaterThan(0);
    }
  });

  it("keeps the humanizer rules: no em or en dashes in the copy", () => {
    for (const e of manifest) expect(`${e.title} ${e.summary} ${e.story}`, e.file).not.toMatch(/[—–]/);
  });

  it("reads category and size from every file name except the WhatsApp photo", () => {
    const unreadable = manifest.filter((e) => parsePaintingFilename(e.file).widthCm === null).map((e) => e.file);
    expect(unreadable).toEqual(["WhatsApp_Image_2022-09-03_at_1.04.05_PM.jpeg"]);
  });
});
