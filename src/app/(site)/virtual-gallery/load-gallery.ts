import "server-only";
import { env } from "@/lib/env";
import { buildGallery, type Gallery } from "@/modules/gallery3d/layout";
import { gallery3dInput, hasDatabase } from "@/modules/services";

export async function loadGallery3d(): Promise<Gallery> {
  const cloud = env.CLOUDINARY_CLOUD_NAME;
  if (!hasDatabase() || !cloud) return buildGallery({ featured: [], wings: [] });
  const result = await gallery3dInput(cloud);
  if (!result.ok)
    throw new Error(
      "The 3D gallery could not be loaded. If you just updated the code, run pnpm db:migrate and restart.",
    );
  return buildGallery(result.data);
}
