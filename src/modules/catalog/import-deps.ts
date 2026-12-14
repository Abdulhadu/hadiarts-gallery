import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Database } from "@/db/connect";
import { destroyImage, uploadImageFile, type CloudinaryConfig, type ServerUpload } from "@/lib/cloudinary";
import { createMediaRepository } from "@/modules/media/media-repository";
import { createMediaService } from "@/modules/media/media-service";
import { createAdminCatalogRepository } from "./admin-catalog-repository";
import { eq } from "drizzle-orm";
import { products as productsTable } from "@/db/schema";
import type { ImportDeps, PublishDeps, RetireDeps } from "./import-paintings";
import { createProductAdminRepository } from "./product-admin-repository";
import { createProductAdminService } from "./product-admin-service";

type Uploader = (bytes: Uint8Array, filename: string, publicId: string) => Promise<ServerUpload>;

export function createImportDeps(
  db: Database,
  options: { cloudinary: CloudinaryConfig; imagesDir: string; upload?: Uploader },
): ImportDeps & RetireDeps & PublishDeps {
  const catalog = createAdminCatalogRepository(db);
  const products = createProductAdminService(createProductAdminRepository(db));
  const media = createMediaService(createMediaRepository(db), {
    secret: options.cloudinary.apiSecret,
    destroy: (publicId) => destroyImage(options.cloudinary, publicId),
  });
  let categories: Map<string, string> | undefined;
  let existing: Map<string, { id: string; photoCount: number }> | undefined;

  return {
    async categoryIdFor(slug) {
      categories ??= new Map((await catalog.listCategories("painting")).map((c) => [c.slug, c.id]));
      return categories.get(slug) ?? null;
    },
    async findExisting(slug) {
      existing ??= new Map((await catalog.listForAdmin()).map((p) => [p.slug, { id: p.id, photoCount: p.photoCount }]));
      return existing.get(slug) ?? null;
    },
    createProduct: (input) => products.createProduct(input),
    updateProduct: (id, input) => products.updateProduct(id, input),
    readImage: async (file) => new Uint8Array(await readFile(path.join(options.imagesDir, file))),
    upload:
      options.upload ??
      ((bytes, filename, publicId) => uploadImageFile(options.cloudinary, { bytes, filename, publicId })),
    attach: (productId, upload) => media.attach(productId, upload),
    async publish(id) {
      await db
        .update(productsTable)
        .set({ status: "published", publishedAt: new Date(), updatedAt: new Date() })
        .where(eq(productsTable.id, id));
    },
    async archive(id) {
      await db.update(productsTable).set({ status: "archived", updatedAt: new Date() }).where(eq(productsTable.id, id));
    },
  };
}
