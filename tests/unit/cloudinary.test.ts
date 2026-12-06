import { describe, expect, it } from "vitest";
import { createUploadSignature, imageUrl, signParams, verifyUploadResponse } from "@/lib/cloudinary";

describe("signParams", () => {
  it("matches Cloudinary's documented example", () => {
    const signature = signParams(
      { timestamp: 1315060510, public_id: "sample_image", eager: "w_400,h_300,c_pad|w_260,h_200,c_crop" },
      "abcd",
    );
    expect(signature).toBe("bfd09f95f331f558cbd1320e67aa8d488770583e");
  });
});

describe("createUploadSignature", () => {
  it("signs the folder, formats and timestamp for the browser upload", () => {
    const config = { cloudName: "demo", apiKey: "123456789012345", apiSecret: "secret" };
    const upload = createUploadSignature(config, new Date("2026-12-06T10:00:00Z"));
    expect(upload).toMatchObject({
      cloudName: "demo",
      apiKey: "123456789012345",
      timestamp: 1796551200,
      folder: "hadiarts/paintings",
      allowedFormats: "jpg,jpeg,png,webp",
    });
    expect(upload.signature).toBe(
      signParams(
        { timestamp: 1796551200, folder: "hadiarts/paintings", allowed_formats: "jpg,jpeg,png,webp" },
        "secret",
      ),
    );
  });
});

describe("verifyUploadResponse", () => {
  const secret = "secret";
  const genuine = { publicId: "hadiarts/paintings/abc", version: 1700000000 };
  const signature = signParams({ public_id: genuine.publicId, version: genuine.version }, secret);

  it("accepts a response signed by Cloudinary", () => {
    expect(verifyUploadResponse({ ...genuine, signature }, secret)).toBe(true);
  });

  it("refuses a response whose public id was changed", () => {
    expect(verifyUploadResponse({ ...genuine, publicId: "hadiarts/paintings/other", signature }, secret)).toBe(false);
  });

  it("refuses a malformed signature without throwing", () => {
    expect(verifyUploadResponse({ ...genuine, signature: "short" }, secret)).toBe(false);
  });
});

describe("imageUrl", () => {
  it("builds a resized, auto-format URL", () => {
    expect(imageUrl("demo", "hadiarts/paintings/abc", 800)).toBe(
      "https://res.cloudinary.com/demo/image/upload/c_limit,w_800,q_auto,f_auto/hadiarts/paintings/abc",
    );
  });
});
