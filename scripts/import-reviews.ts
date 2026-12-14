import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { uploadImageFile } from "@/lib/cloudinary";
import { importReviewPhotos } from "@/modules/content/import-reviews";
import { parseReviewFile } from "@/modules/content/reviews";

const FILE = "content/reviews/fiverr.json";
const PHOTOS = "review-photos";

for (const file of [".env.local", ".env"]) if (existsSync(file)) process.loadEnvFile(file);

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing`);
  return value;
}

async function main() {
  const cloudinary = {
    cloudName: required("CLOUDINARY_CLOUD_NAME"),
    apiKey: required("CLOUDINARY_API_KEY"),
    apiSecret: required("CLOUDINARY_API_SECRET"),
  };
  await mkdir(PHOTOS, { recursive: true });
  const file = parseReviewFile(JSON.parse(await readFile(FILE, "utf8")));
  const result = await importReviewPhotos(file, {
    async download(url) {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Download failed with status ${response.status}: ${url}`);
      return new Uint8Array(await response.arrayBuffer());
    },
    async upload(bytes, publicId) {
      await writeFile(path.join(PHOTOS, `${publicId}.jpg`), bytes);
      const uploaded = await uploadImageFile(cloudinary, { bytes, filename: `${publicId}.jpg`, publicId });
      console.log(`${publicId}: ${uploaded.width} x ${uploaded.height}`);
      return { publicId: uploaded.publicId, width: uploaded.width, height: uploaded.height };
    },
  });
  await writeFile(FILE, `${JSON.stringify(result, null, 2)}\n`);
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
