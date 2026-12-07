import { describe, expect, it } from "vitest";
import { parsePrice } from "@/lib/money";
import { paintingFromForm } from "@/modules/catalog/painting-form";
import { productInput } from "@/modules/catalog/product-input";

function form(fields: Record<string, string>): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
}

const base = {
  categoryId: "11111111-1111-4111-8111-111111111111",
  title: "Evening field",
  medium: "Oil on canvas",
  widthCm: "61",
  heightCm: "76",
  year: "2025",
  frame: "gold",
  price: "450",
  availability: "available",
  status: "draft",
};

describe("parsePrice", () => {
  it("turns dollars into cents", () => {
    expect(parsePrice("450")).toBe(45000);
    expect(parsePrice("450.5")).toBe(45050);
    expect(parsePrice("1,200")).toBe(120000);
    expect(parsePrice(" 99.99 ")).toBe(9999);
  });

  it("accepts commas only as thousands separators", () => {
    expect(parsePrice("1,200.50")).toBe(120050);
    expect(parsePrice("12,345,678")).toBe(1234567800);
    expect(parsePrice("12,50")).toBeNaN();
    expect(parsePrice("1,2")).toBeNaN();
    expect(parsePrice("1,20,000")).toBeNaN();
  });

  it("treats an empty price as price on request", () => {
    expect(parsePrice("")).toBeUndefined();
  });

  it("marks negative, text and over-precise prices as invalid", () => {
    expect(parsePrice("-5")).toBeNaN();
    expect(parsePrice("abc")).toBeNaN();
    expect(parsePrice("10.999")).toBeNaN();
  });
});

describe("paintingFromForm", () => {
  it("builds a valid painting input", () => {
    const parsed = productInput.safeParse(paintingFromForm(form(base)));
    expect(parsed.success).toBe(true);
    expect(parsed.data).toMatchObject({
      typeKey: "painting",
      priceCents: 45000,
      isFeatured: false,
      attributes: { medium: "Oil on canvas", widthCm: 61, heightCm: 76, year: 2025, frame: "gold" },
    });
  });

  it("reads the featured checkbox", () => {
    expect(paintingFromForm(form({ ...base, isFeatured: "on" }))).toMatchObject({ isFeatured: true });
  });

  it("drops blank optional fields so defaults apply", () => {
    const input = paintingFromForm(form({ ...base, summary: "  ", slug: "", price: "", sortOrder: "" }));
    expect(input).toMatchObject({ summary: undefined, slug: undefined, priceCents: undefined, sortOrder: undefined });
  });

  it("makes an invalid price fail validation", () => {
    expect(productInput.safeParse(paintingFromForm(form({ ...base, price: "-5" }))).success).toBe(false);
  });
});
