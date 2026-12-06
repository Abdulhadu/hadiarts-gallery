import { describe, expect, it } from "vitest";
import { slugify } from "@/lib/slug";

describe("slugify", () => {
  it("strips accents, punctuation and dashes into clean ASCII", () => {
    expect(slugify("Mère & Child — Oil!")).toBe("mere-child-oil");
  });

  it("collapses repeated separators and trims the ends", () => {
    expect(slugify("  --Salt   Range__at Dawn--  ")).toBe("salt-range-at-dawn");
  });

  it("refuses a title with no usable letters", () => {
    expect(() => slugify("  ")).toThrowError(expect.objectContaining({ code: "VALIDATION" }));
    expect(() => slugify("🎨!!")).toThrowError(expect.objectContaining({ code: "VALIDATION" }));
  });

  it("caps the length at 120 with no trailing dash", () => {
    const slug = slugify(`${"a".repeat(119)} bcd ${"e".repeat(170)}`);
    expect(slug.length).toBeLessThanOrEqual(120);
    expect(slug.endsWith("-")).toBe(false);
  });
});
