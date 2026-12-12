import "server-only";
import { db } from "@/db/client";
import { destroyImage, type CloudinaryConfig } from "@/lib/cloudinary";
import { sendEmail, type EmailMessage } from "@/lib/email";
import { logger } from "@/lib/logger";
import { site } from "@/lib/site";
import { env, requireEnv } from "@/lib/env";
import { createAdminCatalogRepository } from "@/modules/catalog/admin-catalog-repository";
import { createCatalogRepository } from "@/modules/catalog/catalog-repository";
import { createCatalogService } from "@/modules/catalog/catalog-service";
import { createProductAdminRepository } from "@/modules/catalog/product-admin-repository";
import { createProductAdminService } from "@/modules/catalog/product-admin-service";
import { createMediaRepository } from "@/modules/media/media-repository";
import { createMediaService } from "@/modules/media/media-service";
import { createEmailNotifier } from "@/modules/commission/order-emails";
import { createOrderRepository } from "@/modules/commission/order-repository";
import { createOrderService } from "@/modules/commission/order-service";
import { createPriceRepository } from "@/modules/commission/price-repository";
import { createPriceService } from "@/modules/commission/price-service";
import { paymentFromEnv, renderInvoicePdf } from "@/modules/orders/invoice";
import { createOrderAdminRepository } from "@/modules/orders/order-admin-repository";
import { createOrderAdminService } from "@/modules/orders/order-admin-service";
import { createShippingRepository } from "@/modules/shipping/shipping-repository";
import { createShippingService } from "@/modules/shipping/shipping-service";
import { createContactService } from "@/modules/contact/contact-service";
import { verifyTurnstile } from "@/lib/turnstile";
import { withErrorHandling } from "@/lib/errors";
import { collectGalleryInput } from "@/modules/gallery3d/gallery-data";
import {
  latestPublishedLayout,
  listLayoutPaintings,
  listLayoutRooms,
  publishLayout,
} from "@/modules/gallery3d/layout-repository";
import { createGalleryLayoutService } from "@/modules/gallery3d/layout-service";
import { listSitemapPaintings } from "@/modules/seo/sitemap-repository";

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

export function sitemapPaintings() {
  return withErrorHandling("seo.sitemap", () => listSitemapPaintings(db()));
}

export function galleryLayoutService() {
  return createGalleryLayoutService({
    rooms: () => listLayoutRooms(db()),
    paintings: () => listLayoutPaintings(db()),
    latest: () => latestPublishedLayout(db()),
    publish: (layout) => publishLayout(db(), layout),
  });
}

export function gallery3dInput(cloudName: string) {
  return withErrorHandling("gallery3d.input", async () =>
    collectGalleryInput(createCatalogRepository(db()), cloudName, await latestPublishedLayout(db())),
  );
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

export function photoSessionSecret(): string {
  return requireEnv("AUTH_SECRET");
}

export function turnstileSecret(): string {
  return requireEnv("TURNSTILE_SECRET_KEY");
}

const DEFAULT_FROM = "HadiArts Gallery <onboarding@resend.dev>";

function emailSender(): (message: EmailMessage) => Promise<void> {
  if (env.EMAIL_TRANSPORT === "log") {
    return async (message) => {
      logger.info({ operation: "email.logged", subject: message.subject }, "Email not sent (EMAIL_TRANSPORT=log)");
    };
  }
  const config = { apiKey: requireEnv("RESEND_API_KEY"), from: env.EMAIL_FROM ?? DEFAULT_FROM };
  return (message) => sendEmail(message, config);
}

export function orderService() {
  const cloud = cloudinaryConfig();
  return createOrderService({
    store: createOrderRepository(db()),
    prices: createPriceRepository(db()),
    notifier: createEmailNotifier({
      send: emailSender(),
      adminEmail: requireEnv("ADMIN_EMAIL"),
      cloud,
      siteUrl: site.url,
      whatsappNumber: site.whatsappNumber,
    }),
    cloudinarySecret: cloud.apiSecret,
    sessionSecret: photoSessionSecret(),
  });
}

export function orderAdminService() {
  return createOrderAdminService({
    store: createOrderAdminRepository(db()),
    payment: paymentFromEnv(process.env),
    adminEmail: requireEnv("ADMIN_EMAIL"),
    send: emailSender(),
    renderPdf: renderInvoicePdf,
  });
}

export function shippingService() {
  return createShippingService(createShippingRepository(db()));
}

export function contactService() {
  return createContactService({
    adminEmail: requireEnv("ADMIN_EMAIL"),
    verify: (token) => verifyTurnstile(token, turnstileSecret()),
    send: emailSender(),
  });
}
