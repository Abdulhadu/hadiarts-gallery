import { z } from "@/lib/zod";
import { AppError, withErrorHandling, type Result } from "@/lib/errors";
import { parsePrice } from "@/lib/money";
import { SIZE_KEYS, type PriceRow, type PriceStore } from "./commission-types";

const MAX_CENTS = 10_000_000;
const cents = z.number().int().min(0).max(MAX_CENTS);

const priceInput = z.object({
  sizeKey: z.enum(SIZE_KEYS),
  basePriceCents: cents.nullable(),
  extraFigureCents: cents,
  backgroundChangeCents: cents,
  rushCents: cents,
  isActive: z.boolean(),
});

function field(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value : "";
}

export function priceFromForm(form: FormData): unknown {
  return {
    sizeKey: field(form, "sizeKey"),
    basePriceCents: parsePrice(field(form, "base")) ?? null,
    extraFigureCents: parsePrice(field(form, "extraFigure")) ?? 0,
    backgroundChangeCents: parsePrice(field(form, "background")) ?? 0,
    rushCents: parsePrice(field(form, "rush")) ?? 0,
    isActive: form.get("isActive") === "on",
  };
}

export function createPriceService(store: PriceStore) {
  return {
    listAll(): Promise<Result<PriceRow[]>> {
      return withErrorHandling("commission.listPrices", () => store.list());
    },

    listActive(): Promise<Result<PriceRow[]>> {
      return withErrorHandling("commission.listActivePrices", async () =>
        (await store.list()).filter((row) => row.isActive),
      );
    },

    save(raw: unknown): Promise<Result<true>> {
      return withErrorHandling("commission.savePrice", async () => {
        const parsed = priceInput.safeParse(raw);
        if (!parsed.success) {
          throw new AppError("VALIDATION", "Enter prices like 250 or 1,250.50", parsed.error.issues);
        }
        const { sizeKey, ...update } = parsed.data;
        if (!(await store.update(sizeKey, update))) throw new AppError("NOT_FOUND", "Size not found");
        return true as const;
      });
    },
  };
}
