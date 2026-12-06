import { describe, expect, it } from "vitest";
import {
  createUploadSignature,
  destroyImage,
  imageUrl,
  signParams,
  uploadImageFile,
  verifyUploadResponse,
} from "@/lib/cloudinary";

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

describe("destroyImage", () => {
  it("sends a signed destroy request and accepts 'ok' or 'not found'", async () => {
    const calls: { url: string; body: URLSearchParams }[] = [];
    const fetcher = async (url: string, init: { body: URLSearchParams }) => {
      calls.push({ url, body: init.body });
      return new Response(JSON.stringify({ result: "ok" }), { status: 200 });
    };
    const config = { cloudName: "demo", apiKey: "123", apiSecret: "secret" };
    await destroyImage(config, "hadiarts/paintings/abc", new Date("2026-12-06T10:00:00Z"), fetcher);
    expect(calls[0]?.url).toBe("https://api.cloudinary.com/v1_1/demo/image/destroy");
    const body = calls[0]!.body;
    expect(body.get("public_id")).toBe("hadiarts/paintings/abc");
    expect(body.get("api_key")).toBe("123");
    expect(body.get("signature")).toBe(
      signParams({ public_id: "hadiarts/paintings/abc", timestamp: 1796551200 }, "secret"),
    );
  });

  it("throws when Cloudinary reports an error", async () => {
    const fetcher = async () =>
      new Response(JSON.stringify({ error: { message: "Invalid Signature" } }), { status: 401 });
    const config = { cloudName: "demo", apiKey: "123", apiSecret: "secret" };
    await expect(destroyImage(config, "x", new Date(), fetcher)).rejects.toThrow("Invalid Signature");
  });
});

describe("uploadImageFile", () => {
  it("sends a signed upload with a fixed public id in the painting folder and returns the signed result", async () => {
    let sent: FormData | undefined;
    let target = "";
    const fetcher = async (url: string, init: { body: FormData }) => {
      target = url;
      sent = init.body;
      return new Response(
        JSON.stringify({
          public_id: "hadiarts/paintings/storm",
          version: 17,
          signature: "a".repeat(40),
          width: 1280,
          height: 854,
        }),
        { status: 200 },
      );
    };
    const config = { cloudName: "demo", apiKey: "123", apiSecret: "secret" };
    const result = await uploadImageFile(
      config,
      { bytes: new Uint8Array([1, 2, 3]), filename: "storm.jpg", publicId: "storm" },
      new Date("2026-12-06T10:00:00Z"),
      fetcher,
    );
    expect(target).toBe("https://api.cloudinary.com/v1_1/demo/image/upload");
    expect(sent?.get("folder")).toBe("hadiarts/paintings");
    expect(sent?.get("public_id")).toBe("storm");
    expect(sent?.get("signature")).toBe(
      signParams({ folder: "hadiarts/paintings", public_id: "storm", timestamp: 1796551200 }, "secret"),
    );
    expect(sent?.get("file")).toBeInstanceOf(Blob);
    expect(result).toEqual({
      publicId: "hadiarts/paintings/storm",
      version: 17,
      signature: "a".repeat(40),
      width: 1280,
      height: 854,
    });
  });

  it("throws Cloudinary's message when the upload is refused", async () => {
    const fetcher = async () =>
      new Response(JSON.stringify({ error: { message: "Invalid api_key" } }), { status: 401 });
    const config = { cloudName: "demo", apiKey: "123", apiSecret: "secret" };
    await expect(
      uploadImageFile(config, { bytes: new Uint8Array([1]), filename: "x.jpg", publicId: "x" }, new Date(), fetcher),
    ).rejects.toThrow("Invalid api_key");
  });
});
