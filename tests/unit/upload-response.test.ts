import { describe, expect, it } from "vitest";
import { checkPhotoFile, toPhotoUpload } from "@/components/commission/upload";

describe("buyer photo uploads", () => {
  it("keeps only what the server needs from Cloudinary's reply", () => {
    expect(
      toPhotoUpload({
        public_id: "hadiarts/orders/s/a",
        version: 3,
        signature: "f".repeat(40),
        width: 900,
        height: 1200,
        type: "authenticated",
        url: "x",
      }),
    ).toEqual({ publicId: "hadiarts/orders/s/a", version: 3, signature: "f".repeat(40), width: 900, height: 1200 });
    expect(toPhotoUpload({ error: { message: "Invalid image file" } })).toBeNull();
    expect(toPhotoUpload(null)).toBeNull();
  });

  it("checks size and type before uploading", () => {
    const file = (name: string, type: string, bytes: number) => ({ name, type, size: bytes });
    expect(checkPhotoFile(file("a.jpg", "image/jpeg", 1000))).toBeNull();
    expect(checkPhotoFile(file("a.HEIC", "", 1000))).toBeNull();
    expect(checkPhotoFile(file("a.pdf", "application/pdf", 1000))).toMatch(/JPG, PNG, WebP or HEIC/);
    expect(checkPhotoFile(file("big.jpg", "image/jpeg", 11 * 1024 * 1024))).toMatch(/10 MB/);
  });
});
