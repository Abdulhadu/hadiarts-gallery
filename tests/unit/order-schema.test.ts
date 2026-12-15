import { describe, expect, it } from "vitest";
import { orderInput, PHOTO_REQUIRED, normaliseWhatsapp } from "@/modules/commission/order-schema";
import { photo, validOrder } from "../fakes/order-fixture";

describe("order input", () => {
  it("accepts a complete order and cleans the WhatsApp number", () => {
    const parsed = orderInput.parse(validOrder);
    expect(parsed.whatsapp).toBe("447700900123");
    expect(parsed.name).toBe("Ayesha Khan");
  });

  it("needs a photo for portraits and copies, not for abstract or landscape", () => {
    expect(PHOTO_REQUIRED).toEqual(["memorial", "pet", "family", "couple", "copy"]);
    expect(orderInput.safeParse({ ...validOrder, photos: [] }).success).toBe(false);
    expect(orderInput.safeParse({ ...validOrder, type: "abstract", photos: [] }).success).toBe(true);
  });

  it("refuses more than 10 photos, the same photo twice and unknown choices", () => {
    const many = Array.from({ length: 11 }, (_, i) => ({ ...photo, publicId: `hadiarts/orders/s/p${i}` }));
    expect(orderInput.safeParse({ ...validOrder, photos: many }).success).toBe(false);
    expect(orderInput.safeParse({ ...validOrder, photos: [photo, photo] }).success).toBe(false);
    expect(orderInput.safeParse({ ...validOrder, type: "sculpture" }).success).toBe(false);
    expect(orderInput.safeParse({ ...validOrder, sizeKey: "99x99" }).success).toBe(false);
    expect(orderInput.safeParse({ ...validOrder, country: "XX" }).success).toBe(false);
    expect(orderInput.safeParse({ ...validOrder, figures: 0 }).success).toBe(false);
    expect(orderInput.safeParse({ ...validOrder, figures: 7 }).success).toBe(false);
  });

  it("refuses a bad email, a short name, long notes and a WhatsApp number that is not a phone number", () => {
    expect(orderInput.safeParse({ ...validOrder, email: "not-an-email" }).success).toBe(false);
    expect(orderInput.safeParse({ ...validOrder, name: "A" }).success).toBe(false);
    expect(orderInput.safeParse({ ...validOrder, notes: "x".repeat(2001) }).success).toBe(false);
    expect(orderInput.safeParse({ ...validOrder, whatsapp: "call me" }).success).toBe(false);
    expect(orderInput.safeParse({ ...validOrder, whatsapp: "" }).data?.whatsapp).toBeUndefined();
  });

  it("normalises phone numbers to digits", () => {
    expect(normaliseWhatsapp(" +1 (415) 555-0100 ")).toBe("14155550100");
    expect(normaliseWhatsapp("00923001234567")).toBe("923001234567");
  });

  it("accepts a custom size in inches and needs both sides of at least 8 by 10", () => {
    const parsed = orderInput.parse({ ...validOrder, sizeKey: "custom", customWidthIn: 24.26, customHeightIn: 30 });
    expect(parsed).toMatchObject({ sizeKey: "custom", customWidthIn: 24.3, customHeightIn: 30 });
    for (const custom of [
      {},
      { customWidthIn: 24 },
      { customWidthIn: 7, customHeightIn: 30 },
      { customWidthIn: 8, customHeightIn: 9 },
      { customWidthIn: 24, customHeightIn: 121 },
    ]) {
      expect(orderInput.safeParse({ ...validOrder, sizeKey: "custom", ...custom }).success).toBe(false);
    }
  });

  it("reports a too small custom size even while later answers are still empty", () => {
    const result = orderInput.safeParse({
      ...validOrder,
      type: "abstract",
      notes: "",
      photos: [],
      photoSession: "",
      name: "",
      email: "",
      whatsapp: "",
      country: "",
      sizeKey: "custom",
      customWidthIn: 7,
      customHeightIn: 9,
    });
    const paths = result.error?.issues.map((issue) => issue.path[0]);
    expect(paths).toContain("customWidthIn");
    expect(paths).toContain("name");
  });

  it("ignores an out of range custom number left behind when a standard size is chosen", () => {
    const parsed = orderInput.safeParse({ ...validOrder, customWidthIn: 150, customHeightIn: 0.5 });
    expect(parsed.success).toBe(true);
    const custom = orderInput.safeParse({ ...validOrder, sizeKey: "custom", customWidthIn: 150, customHeightIn: 30 });
    expect(custom.error?.issues.map((i) => i.message)).toContain("Up to 120 in; write to Hadi for larger");
  });

  it("drops custom numbers when a standard size is chosen", () => {
    const parsed = orderInput.parse({ ...validOrder, customWidthIn: 24, customHeightIn: 30 });
    expect(parsed.customWidthIn).toBeUndefined();
    expect(parsed.customHeightIn).toBeUndefined();
  });
});
