import type { PrivateUploadSignature } from "@/lib/cloudinary";
import { MAX_PHOTO_BYTES, type PhotoUpload } from "@/modules/commission/order-schema";

const TYPES = /^image\/(jpeg|png|webp|heic|heif)$/;
const EXTENSIONS = /\.(jpe?g|png|webp|heic|heif)$/i;

type FileLike = { name: string; type: string; size: number };

export function checkPhotoFile(file: FileLike): string | null {
  if (!TYPES.test(file.type) && !EXTENSIONS.test(file.name)) return "Use JPG, PNG, WebP or HEIC photos.";
  if (file.size > MAX_PHOTO_BYTES) return "Each photo must be under 10 MB.";
  return null;
}

export function toPhotoUpload(body: unknown): PhotoUpload | null {
  if (!body || typeof body !== "object") return null;
  const b = body as Record<string, unknown>;
  if (typeof b.public_id !== "string" || typeof b.version !== "number" || typeof b.signature !== "string") return null;
  if (typeof b.width !== "number" || typeof b.height !== "number") return null;
  return { publicId: b.public_id, version: b.version, signature: b.signature, width: b.width, height: b.height };
}

export function uploadPhoto(
  file: File,
  permit: PrivateUploadSignature,
  onProgress: (fraction: number) => void,
): Promise<PhotoUpload> {
  const form = new FormData();
  form.append("file", file);
  form.append("api_key", permit.apiKey);
  form.append("timestamp", String(permit.timestamp));
  form.append("folder", permit.folder);
  form.append("allowed_formats", permit.allowedFormats);
  form.append("type", permit.type);
  form.append("signature", permit.signature);
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open("POST", `https://api.cloudinary.com/v1_1/${permit.cloudName}/image/upload`);
    xhr.upload.onprogress = (event) => event.lengthComputable && onProgress(event.loaded / event.total);
    xhr.onerror = () => reject(new Error("The upload was interrupted. Check your connection and try again."));
    xhr.onload = () => {
      let body: unknown = null;
      try {
        body = JSON.parse(xhr.responseText);
      } catch {
        body = null;
      }
      const photo = xhr.status < 300 ? toPhotoUpload(body) : null;
      if (photo) resolve(photo);
      else reject(new Error("This photo could not be uploaded. Try a JPG or PNG under 10 MB."));
    };
    xhr.send(form);
  });
}
