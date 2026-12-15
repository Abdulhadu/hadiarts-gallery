import { verifyUploadResponse } from "@/lib/cloudinary";
import { AppError, withErrorHandling, type Result } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { COMMISSION_TYPES, type PriceRow, type PriceStore } from "./commission-types";
import { orderInput, type OrderInput } from "./order-schema";
import type { OrderNotifier, OrderStore } from "./order-types";
import { readPhotoSession } from "./photo-session";
import { CUSTOM_KEY, customOption } from "./custom-size";
import { quoteCommission, type PriceOption } from "./pricing";

type Deps = {
  store: OrderStore;
  prices: PriceStore;
  notifier: OrderNotifier;
  cloudinarySecret: string;
  sessionSecret: string;
  now?: () => Date;
};

function checkPhotos(input: OrderInput, deps: Deps, now: Date) {
  const session = readPhotoSession(input.photoSession, deps.sessionSecret, now);
  if (!session) throw new AppError("VALIDATION", "This form has expired. Reload the page and add your photos again.");
  for (const photo of input.photos) {
    if (!photo.publicId.startsWith(`${session.folder}/`) || !verifyUploadResponse(photo, deps.cloudinarySecret)) {
      throw new AppError("VALIDATION", "One of the photos could not be verified. Remove it and upload it again.");
    }
  }
}

function chooseOption(input: OrderInput, rows: PriceRow[]): PriceOption {
  if (input.sizeKey === CUSTOM_KEY) {
    const option = customOption(input.customWidthIn ?? 0, input.customHeightIn ?? 0, rows);
    if (!option) throw new AppError("VALIDATION", "The smallest custom size is 8 × 10 in.");
    return option;
  }
  const option = rows.find((row) => row.sizeKey === input.sizeKey && row.isActive);
  if (!option) throw new AppError("VALIDATION", "That size is no longer offered. Choose another size.");
  return option;
}

export function createOrderService(deps: Deps) {
  const now = deps.now ?? (() => new Date());

  return {
    place(raw: unknown): Promise<Result<{ number: string }>> {
      return withErrorHandling("commission.placeOrder", async () => {
        const parsed = orderInput.safeParse(raw);
        if (!parsed.success) throw new AppError("VALIDATION", "Some answers need another look", parsed.error.issues);
        const input = parsed.data;
        checkPhotos(input, deps, now());
        const option = chooseOption(input, await deps.prices.list());
        const quote = quoteCommission(option, input);
        const saved = await deps.store.createCommission({
          idempotencyKey: input.idempotencyKey,
          customerName: input.name,
          email: input.email,
          whatsapp: input.whatsapp ?? null,
          country: input.country,
          notes: input.notes || null,
          selections: {
            type: input.type,
            sizeKey: input.sizeKey,
            ...(input.sizeKey === CUSTOM_KEY
              ? { customWidthIn: input.customWidthIn, customHeightIn: input.customHeightIn }
              : {}),
            figures: input.figures,
            background: input.background,
            rush: input.rush,
            estimateCents: quote.totalCents,
          },
          photos: input.photos.map((p) => ({ cloudinaryId: p.publicId, width: p.width, height: p.height })),
        });
        if (saved.created) {
          await deps.notifier
            .orderReceived({
              number: saved.number,
              typeLabel: COMMISSION_TYPES.find((t) => t.key === input.type)!.label,
              sizeLabel: option.label,
              lines: quote.lines,
              totalCents: quote.totalCents,
              notes: input.notes || null,
              name: input.name,
              email: input.email,
              whatsapp: input.whatsapp ?? null,
              country: input.country,
              photoIds: input.photos.map((p) => p.publicId),
            })
            .catch((error: unknown) => {
              logger.error(
                {
                  operation: "commission.notify",
                  orderNumber: saved.number,
                  err: error instanceof Error ? error.name : "Error",
                },
                "Order saved but an email could not be sent",
              );
            });
        }
        return { number: saved.number };
      });
    },
  };
}
