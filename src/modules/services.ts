import "server-only";
import { db } from "@/db/client";
import { destroyImage, type CloudinaryConfig } from "@/lib/cloudinary";
import { env, requireEnv } from "@/lib/env";
import { createAdminCatalogRepository } from "@/modules/catalog/admin-catalog-repository";
import { createCatalogRepository } from "@/modules/catalog/catalog-repository";
import { createCatalogService } from "@/modules/catalog/catalog-service";
import { createProductAdminRepository } from "@/modules/catalog/product-admin-repository";
import { createProductAdminService } from "@/modules/catalog/product-admin-service";
import { createMediaRepository } from "@/modules/media/media-repository";
import { createMediaService } from "@/modules/media/media-service";
import { createPriceRepository } from "@/modules/commission/price-repository";
import { createPriceService } from "@/modules/commission/price-service";

export function hasDatabase(): boolean {
  return Boolean(env.DATABASE_URL);
}

export function cloudinaryConfig(): CloudinaryConfig {
  return {
    cloudName: requireEnv("CLOUDINARY_CLOUD_NAME"),
    apiKey: requireEnv("CLOUDINARY_API_KEY"),
    apiSecret: requireEnv("CLOUDINARY_API_SECRET"),
  };
}

export function catalogService() {
  return createCatalogService(createCatalogRepository(db()));
}

export function productAdminService() {
  return createProductAdminService(createProductAdminRepository(db()));
}

export function adminCatalog() {
  return createAdminCatalogRepository(db());
}

export function mediaService() {
  const config = cloudinaryConfig();
  return createMediaService(createMediaRepository(db()), {
    secret: config.apiSecret,
    destroy: (publicId) => destroyImage(config, publicId),
  });
}

export function priceService() {
  return createPriceService(createPriceRepository(db()));
}
