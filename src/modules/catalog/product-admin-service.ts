import { z } from "zod";
import { AppError, withErrorHandling, type Result } from "@/lib/errors";
import { slugify } from "@/lib/slug";
import { productInput } from "./product-input";
import type { NewProductRow, ProductWriter } from "./product-admin-types";
import { parseAttributes } from "./product-types";

type Saved = { id: string; slug: string };

const UNIQUE_VIOLATION = "23505";
const FOREIGN_KEY_VIOLATION = "23503";

function databaseCode(error: unknown): string | undefined {
  if (typeof error !== "object" || error === null) return undefined;
  const code = (error as { code?: unknown }).code;
  const cause = (error as { cause?: unknown }).cause;
  if (typeof code === "string") return code;
  return cause ? databaseCode(cause) : undefined;
}

function toRow(raw: unknown, now: Date): NewProductRow {
  const parsed = productInput.safeParse(raw);
  if (!parsed.success) throw new AppError("VALIDATION", "Invalid product details", parsed.error.issues);
  const input = parsed.data;
  return {
    typeKey: input.typeKey,
    categoryId: input.categoryId,
    slug: slugify(input.slug || input.title),
    title: input.title,
    summary: input.summary || null,
    story: input.story || null,
    status: input.status,
    availability: input.availability,
    priceCents: input.priceCents ?? null,
    currency: input.currency,
    attributes: parseAttributes(input.typeKey, input.attributes),
    isFeatured: input.isFeatured,
    sortOrder: input.sortOrder,
    publishedAt: input.status === "published" ? now : null,
  };
}

async function guarded<T>(work: () => Promise<T>): Promise<T> {
  try {
    return await work();
  } catch (error) {
    const code = databaseCode(error);
    if (code === UNIQUE_VIOLATION) throw new AppError("CONFLICT", "Another painting already uses this slug");
    if (code === FOREIGN_KEY_VIOLATION) throw new AppError("VALIDATION", "The chosen category does not exist");
    throw error;
  }
}

export function createProductAdminService(repo: ProductWriter, now: () => Date = () => new Date()) {
  return {
    createProduct(raw: unknown): Promise<Result<Saved>> {
      return withErrorHandling("catalog.createProduct", async () => {
        const row = toRow(raw, now());
        if (await repo.slugExists(row.slug)) throw new AppError("CONFLICT", "Another painting already uses this slug");
        const { id } = await guarded(() => repo.insert(row));
        return { id, slug: row.slug };
      });
    },

    updateProduct(id: string, raw: unknown): Promise<Result<Saved>> {
      return withErrorHandling("catalog.updateProduct", async () => {
        if (!z.uuid().safeParse(id).success) throw new AppError("VALIDATION", "Invalid product id");
        const row = toRow(raw, now());
        if (await repo.slugExists(row.slug, id)) {
          throw new AppError("CONFLICT", "Another painting already uses this slug");
        }
        const updated = await guarded(() => repo.update(id, row));
        if (!updated) throw new AppError("NOT_FOUND", "Painting not found");
        return { id, slug: row.slug };
      });
    },
  };
}
