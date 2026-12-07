import { and, asc, eq, sql } from "drizzle-orm";
import type { Database } from "@/db/connect";
import { commissionOptions, productTypes } from "@/db/schema";
import type { PriceRow, PriceStore, PriceUpdate } from "./commission-types";

const PAINTING = "painting";

export function createPriceRepository(db: Database): PriceStore {
  const paintingType = db.select({ id: productTypes.id }).from(productTypes).where(eq(productTypes.key, PAINTING));

  return {
    list(): Promise<PriceRow[]> {
      return db
        .select({
          sizeKey: commissionOptions.sizeKey,
          label: commissionOptions.label,
          widthCm: commissionOptions.widthCm,
          heightCm: commissionOptions.heightCm,
          basePriceCents: commissionOptions.basePriceCents,
          extraFigureCents: commissionOptions.extraFigureCents,
          backgroundChangeCents: commissionOptions.backgroundChangeCents,
          rushCents: commissionOptions.rushCents,
          isActive: commissionOptions.isActive,
        })
        .from(commissionOptions)
        .innerJoin(productTypes, eq(productTypes.id, commissionOptions.productTypeId))
        .where(eq(productTypes.key, PAINTING))
        .orderBy(
          asc(sql`${commissionOptions.widthCm} * ${commissionOptions.heightCm}`),
          asc(commissionOptions.sizeKey),
        );
    },

    async update(sizeKey: string, update: PriceUpdate): Promise<boolean> {
      const rows = await db
        .update(commissionOptions)
        .set(update)
        .where(
          and(eq(commissionOptions.sizeKey, sizeKey), sql`${commissionOptions.productTypeId} in (${paintingType})`),
        )
        .returning({ id: commissionOptions.id });
      return rows.length > 0;
    },
  };
}
