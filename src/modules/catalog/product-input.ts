import { z } from "@/lib/zod";

export const productInput = z.object({
  typeKey: z.string().min(1).max(40),
  categoryId: z.uuid(),
  title: z.string().trim().min(2).max(160),
  slug: z.string().trim().max(160).optional(),
  summary: z.string().trim().max(300).optional(),
  story: z.string().trim().max(20_000).optional(),
  status: z.enum(["draft", "published", "archived"]).default("draft"),
  availability: z.enum(["available", "sold", "commission_sample", "made_to_order"]).default("available"),
  priceCents: z.number().int().min(0).max(100_000_000).optional(),
  currency: z
    .string()
    .regex(/^[A-Z]{3}$/)
    .default("USD"),
  attributes: z.unknown(),
  isFeatured: z.boolean().default(false),
  sortOrder: z.number().int().min(-2_147_483_648).max(2_147_483_647).default(0),
});

export type ProductInput = z.infer<typeof productInput>;
