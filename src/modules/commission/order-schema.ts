import { z } from "@/lib/zod";
import { COUNTRY_CODES } from "@/lib/countries";
import { COMMISSION_TYPES, SIZE_KEYS, type CommissionType } from "./commission-types";
import { CUSTOM_KEY, CUSTOM_MAX_SIDE, CUSTOM_MIN } from "./custom-size";

export const MAX_PHOTOS = 10;
export const MAX_PHOTO_BYTES = 10 * 1024 * 1024;
export const PHOTO_REQUIRED: CommissionType[] = ["memorial", "pet", "family", "couple", "copy"];

const TYPE_KEYS = COMMISSION_TYPES.map((t) => t.key) as [CommissionType, ...CommissionType[]];

export function normaliseWhatsapp(raw: string): string {
  return raw.replace(/[\s()+.-]/g, "").replace(/^00/, "");
}

export const photoUpload = z.object({
  publicId: z.string().min(1).max(255),
  version: z.number().int().positive(),
  signature: z.string().regex(/^[0-9a-f]{40}$/),
  width: z.number().int().min(1).max(20_000),
  height: z.number().int().min(1).max(20_000),
});

export type PhotoUpload = z.infer<typeof photoUpload>;

const ORDER_SIZES = [...SIZE_KEYS, CUSTOM_KEY] as const;

const inches = z
  .number("Enter a number")
  .transform((value) => Math.round(value * 10) / 10)
  .optional();

const whatsapp = z
  .string()
  .trim()
  .transform((value) => (value === "" ? undefined : normaliseWhatsapp(value)))
  .refine((value) => value === undefined || /^\d{8,15}$/.test(value), "Enter a WhatsApp number with country code")
  .optional();

const SIZE_FIELDS = new Set<PropertyKey>(["sizeKey", "customWidthIn", "customHeightIn"]);

function sizeFieldsValid(payload: { issues: readonly { path?: readonly PropertyKey[] }[] }) {
  return !payload.issues.some((issue) => SIZE_FIELDS.has(issue.path?.[0] ?? ""));
}

function checkCustomSize(
  order: { sizeKey: string; customWidthIn?: number; customHeightIn?: number },
  ctx: z.RefinementCtx,
) {
  if (order.sizeKey === CUSTOM_KEY) {
    const { customWidthIn: w, customHeightIn: h } = order;
    if (w === undefined) ctx.addIssue({ code: "custom", path: ["customWidthIn"], message: "Enter the width" });
    if (h === undefined) ctx.addIssue({ code: "custom", path: ["customHeightIn"], message: "Enter the height" });
    for (const [key, value] of [
      ["customWidthIn", w],
      ["customHeightIn", h],
    ] as const) {
      if (value !== undefined && value > CUSTOM_MAX_SIDE) {
        ctx.addIssue({ code: "custom", path: [key], message: `Up to ${CUSTOM_MAX_SIDE} in; write to Hadi for larger` });
      }
    }
    if (w !== undefined && h !== undefined && (Math.min(w, h) < CUSTOM_MIN.short || Math.max(w, h) < CUSTOM_MIN.long)) {
      ctx.addIssue({
        code: "custom",
        path: ["customWidthIn"],
        message: `The smallest size is ${CUSTOM_MIN.short} × ${CUSTOM_MIN.long} in`,
      });
    }
  }
}

export const orderInput = z
  .object({
    idempotencyKey: z.uuid(),
    photoSession: z.string().min(1).max(600),
    type: z.enum(TYPE_KEYS, "Choose what you would like painted"),
    sizeKey: z.enum(ORDER_SIZES, "Choose a size"),
    customWidthIn: inches,
    customHeightIn: inches,
    figures: z.number().int().min(1, "At least 1").max(6, "Up to 6; write to Hadi for more"),
    background: z.boolean(),
    rush: z.boolean(),
    notes: z.string().trim().max(2000, "Keep notes under 2000 characters").optional(),
    photos: z.array(photoUpload).max(MAX_PHOTOS, `Up to ${MAX_PHOTOS} photos`),
    name: z.string().trim().min(2, "Enter your name").max(120),
    email: z.email("Enter a valid email").max(254),
    whatsapp,
    country: z.enum(COUNTRY_CODES as [string, ...string[]], "Choose your country"),
  })
  .superRefine(checkCustomSize, { when: sizeFieldsValid })
  .superRefine((order, ctx) => {
    if (PHOTO_REQUIRED.includes(order.type) && order.photos.length === 0) {
      ctx.addIssue({ code: "custom", path: ["photos"], message: "Add at least one photo" });
    }
    if (new Set(order.photos.map((p) => p.publicId)).size !== order.photos.length) {
      ctx.addIssue({ code: "custom", path: ["photos"], message: "The same photo was added twice" });
    }
  })
  .transform((order) =>
    order.sizeKey === CUSTOM_KEY ? order : { ...order, customWidthIn: undefined, customHeightIn: undefined },
  );

export type OrderInput = z.infer<typeof orderInput>;
