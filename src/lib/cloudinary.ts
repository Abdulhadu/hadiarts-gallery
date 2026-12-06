import { createHash, timingSafeEqual } from "node:crypto";

export const PAINTING_FOLDER = "hadiarts/paintings";
export const ALLOWED_FORMATS = "jpg,jpeg,png,webp";

export type CloudinaryConfig = { cloudName: string; apiKey: string; apiSecret: string };

export type UploadSignature = {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  allowedFormats: string;
  signature: string;
};

export function signParams(params: Record<string, string | number>, secret: string): string {
  const payload = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");
  return createHash("sha1")
    .update(payload + secret)
    .digest("hex");
}

export function createUploadSignature(config: CloudinaryConfig, now: Date): UploadSignature {
  const timestamp = Math.floor(now.getTime() / 1000);
  const signature = signParams(
    { timestamp, folder: PAINTING_FOLDER, allowed_formats: ALLOWED_FORMATS },
    config.apiSecret,
  );
  return {
    cloudName: config.cloudName,
    apiKey: config.apiKey,
    timestamp,
    folder: PAINTING_FOLDER,
    allowedFormats: ALLOWED_FORMATS,
    signature,
  };
}

export function verifyUploadResponse(
  response: { publicId: string; version: number; signature: string },
  secret: string,
): boolean {
  const expected = Buffer.from(signParams({ public_id: response.publicId, version: response.version }, secret));
  const given = Buffer.from(response.signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

export function imageUrl(cloudName: string, publicId: string, width: number): string {
  return `https://res.cloudinary.com/${cloudName}/image/upload/c_limit,w_${width},q_auto,f_auto/${publicId}`;
}
