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

export const PRIVATE_FORMATS = "jpg,jpeg,png,webp,heic";

export type PrivateUploadSignature = UploadSignature & { type: "authenticated" };

export function createPrivateUploadSignature(
  config: CloudinaryConfig,
  folder: string,
  now: Date,
): PrivateUploadSignature {
  const timestamp = Math.floor(now.getTime() / 1000);
  const params = { timestamp, folder, allowed_formats: PRIVATE_FORMATS, type: "authenticated" } as const;
  return {
    cloudName: config.cloudName,
    apiKey: config.apiKey,
    timestamp,
    folder,
    allowedFormats: PRIVATE_FORMATS,
    type: "authenticated",
    signature: signParams(params, config.apiSecret),
  };
}

export function signedPrivateImageUrl(config: CloudinaryConfig, publicId: string, width: number): string {
  const transformation = `c_limit,f_jpg,q_auto,w_${width}`;
  const signature = createHash("sha1")
    .update(`${transformation}/${publicId}${config.apiSecret}`)
    .digest("base64url")
    .slice(0, 8);
  return `https://res.cloudinary.com/${config.cloudName}/image/authenticated/s--${signature}--/${transformation}/v1/${publicId}`;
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

export function previewUrl(cloudName: string, publicId: string): string {
  return `https://res.cloudinary.com/${cloudName}/image/upload/c_limit,w_32,q_30,e_blur:300,f_auto/${publicId}`;
}

export type PreviewStyle = {
  backgroundColor: string;
  backgroundImage: string;
  backgroundPosition: string;
  backgroundSize: string;
};

export function previewStyle(url: string): PreviewStyle {
  return {
    backgroundColor: "#d9cfc0",
    backgroundImage: `url("${url}")`,
    backgroundPosition: "center",
    backgroundSize: "cover",
  };
}

type Fetcher = (url: string, init: { method: string; body: URLSearchParams }) => Promise<Response>;

export async function destroyImage(
  config: CloudinaryConfig,
  publicId: string,
  now: Date = new Date(),
  fetcher: Fetcher = fetch,
): Promise<void> {
  const timestamp = Math.floor(now.getTime() / 1000);
  const body = new URLSearchParams({
    public_id: publicId,
    timestamp: String(timestamp),
    api_key: config.apiKey,
    signature: signParams({ public_id: publicId, timestamp }, config.apiSecret),
  });
  const response = await fetcher(`https://api.cloudinary.com/v1_1/${config.cloudName}/image/destroy`, {
    method: "POST",
    body,
  });
  const payload = (await response.json().catch(() => ({}))) as { result?: string; error?: { message?: string } };
  if (!response.ok || (payload.result !== "ok" && payload.result !== "not found")) {
    throw new Error(payload.error?.message ?? `Cloudinary destroy failed with status ${response.status}`);
  }
}

type UploadFetcher = (url: string, init: { method: string; body: FormData }) => Promise<Response>;

export type ServerUpload = { publicId: string; version: number; signature: string; width: number; height: number };

export async function uploadImageFile(
  config: CloudinaryConfig,
  file: { bytes: Uint8Array; filename: string; publicId: string },
  now: Date = new Date(),
  fetcher: UploadFetcher = fetch,
): Promise<ServerUpload> {
  const timestamp = Math.floor(now.getTime() / 1000);
  const body = new FormData();
  body.set("file", new Blob([new Uint8Array(file.bytes)]), file.filename);
  body.set("api_key", config.apiKey);
  body.set("timestamp", String(timestamp));
  body.set("folder", PAINTING_FOLDER);
  body.set("public_id", file.publicId);
  body.set("signature", signParams({ folder: PAINTING_FOLDER, public_id: file.publicId, timestamp }, config.apiSecret));
  const response = await fetcher(`https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`, {
    method: "POST",
    body,
  });
  const json = (await response.json().catch(() => ({}))) as {
    public_id?: string;
    version?: number;
    signature?: string;
    width?: number;
    height?: number;
    error?: { message?: string };
  };
  if (!response.ok || !json.public_id || !json.version || !json.signature || !json.width || !json.height) {
    throw new Error(json.error?.message ?? `Cloudinary upload failed with status ${response.status}`);
  }
  return {
    publicId: json.public_id,
    version: json.version,
    signature: json.signature,
    width: json.width,
    height: json.height,
  };
}
