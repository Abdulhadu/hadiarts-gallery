import { z } from "@/lib/zod";
import { PAINTING_FOLDER, verifyUploadResponse } from "@/lib/cloudinary";
import { AppError, withErrorHandling, type Result } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { MAX_PHOTOS, PHOTO_KINDS, type MediaStore, type PaintingImage } from "./media-types";

const DEFAULT_ALT = "Painting photo";

const uuid = z.uuid();
const altText = z.string().trim().min(1).max(200);
const photoKind = z.enum(PHOTO_KINDS);

const uploadResult = z.object({
  publicId: z.string().startsWith(`${PAINTING_FOLDER}/`).max(255),
  version: z.number().int().positive(),
  signature: z.string().regex(/^[0-9a-f]{40}$/),
  width: z.number().int().min(1).max(20_000),
  height: z.number().int().min(1).max(20_000),
  alt: z.string().trim().max(200).optional(),
});

type Options = { secret: string; destroy: (cloudinaryId: string) => Promise<void> };

function discard(destroy: Options["destroy"], cloudinaryId: string) {
  return destroy(cloudinaryId).catch((error: unknown) => {
    logger.warn(
      { operation: "media.destroy", err: error instanceof Error ? error.message : String(error) },
      "Cloudinary delete failed; the image is unlinked but still stored",
    );
  });
}

function ids(...values: string[]) {
  if (!values.every((v) => uuid.safeParse(v).success)) throw new AppError("VALIDATION", "Invalid id");
}

export function createMediaService(store: MediaStore, options: Options) {
  return {
    list(productId: string): Promise<Result<PaintingImage[]>> {
      return withErrorHandling("media.list", async () => {
        ids(productId);
        return store.list(productId);
      });
    },

    attach(productId: string, raw: unknown): Promise<Result<PaintingImage>> {
      return withErrorHandling("media.attach", async () => {
        ids(productId);
        const parsed = uploadResult.safeParse(raw);
        if (!parsed.success) throw new AppError("VALIDATION", "The upload result is not valid", parsed.error.issues);
        const upload = parsed.data;
        if (!verifyUploadResponse(upload, options.secret)) {
          throw new AppError("VALIDATION", "The upload could not be verified with Cloudinary");
        }
        const added = await store
          .addIfRoom(
            productId,
            {
              cloudinaryId: upload.publicId,
              width: upload.width,
              height: upload.height,
              alt: upload.alt || DEFAULT_ALT,
            },
            MAX_PHOTOS,
          )
          .catch(async (error: unknown) => {
            await discard(options.destroy, upload.publicId);
            throw error;
          });
        if (!added) {
          await discard(options.destroy, upload.publicId);
          throw new AppError("CONFLICT", `A painting can have at most ${MAX_PHOTOS} photos`);
        }
        return added;
      });
    },

    reorder(productId: string, order: string[]): Promise<Result<true>> {
      return withErrorHandling("media.reorder", async () => {
        ids(productId, ...order);
        if (!(await store.reorder(productId, order))) {
          throw new AppError("VALIDATION", "The new order must list every photo of this painting once");
        }
        return true as const;
      });
    },

    setAlt(productId: string, imageId: string, alt: string): Promise<Result<true>> {
      return withErrorHandling("media.setAlt", async () => {
        ids(productId, imageId);
        const parsed = altText.safeParse(alt);
        if (!parsed.success) throw new AppError("VALIDATION", "Description must be 1 to 200 characters");
        if (!(await store.updateAlt(productId, imageId, parsed.data)))
          throw new AppError("NOT_FOUND", "Photo not found");
        return true as const;
      });
    },

    setKind(productId: string, imageId: string, kind: string): Promise<Result<true>> {
      return withErrorHandling("media.setKind", async () => {
        ids(productId, imageId);
        const parsed = photoKind.safeParse(kind);
        if (!parsed.success) throw new AppError("VALIDATION", "Choose what the photo shows");
        if (!(await store.setKind(productId, imageId, parsed.data))) throw new AppError("NOT_FOUND", "Photo not found");
        return true as const;
      });
    },

    remove(productId: string, imageId: string): Promise<Result<true>> {
      return withErrorHandling("media.remove", async () => {
        ids(productId, imageId);
        const removed = await store.remove(productId, imageId);
        if (!removed) throw new AppError("NOT_FOUND", "Photo not found");
        await discard(options.destroy, removed.cloudinaryId);
        return true as const;
      });
    },
  };
}
