import { and, asc, count, eq, inArray, max, sql } from "drizzle-orm";
import type { Database } from "@/db/connect";
import { productMedia, products } from "@/db/schema";
import type { MediaStore, NewImage, PaintingImage, PhotoKind } from "./media-types";
import { orientationOf } from "./orientation";

type Row = Omit<PaintingImage, "orientation">;

const columns = {
  id: productMedia.id,
  cloudinaryId: productMedia.cloudinaryId,
  width: productMedia.width,
  height: productMedia.height,
  alt: productMedia.alt,
  sortOrder: productMedia.sortOrder,
  kind: productMedia.kind,
};

function toImage(row: Row): PaintingImage {
  return { ...row, orientation: orientationOf(row.width, row.height) };
}

export function createMediaRepository(db: Database): MediaStore {
  return {
    async list(productId: string) {
      const rows = await db
        .select(columns)
        .from(productMedia)
        .where(eq(productMedia.productId, productId))
        .orderBy(asc(productMedia.sortOrder), asc(productMedia.id));
      return rows.map(toImage);
    },

    async addIfRoom(productId: string, image: NewImage, limit: number) {
      return db.transaction(async (tx) => {
        const [locked] = await tx
          .select({ id: products.id })
          .from(products)
          .where(eq(products.id, productId))
          .for("update");
        if (!locked) return null;
        const [stats] = await tx
          .select({ total: count(), last: max(productMedia.sortOrder) })
          .from(productMedia)
          .where(eq(productMedia.productId, productId));
        if ((stats?.total ?? 0) >= limit) return null;
        const [row] = await tx
          .insert(productMedia)
          .values({ ...image, productId, kind: "main", sortOrder: (stats?.last ?? -1) + 1 })
          .returning(columns);
        return row ? toImage(row) : null;
      });
    },

    async reorder(productId: string, ids: string[]) {
      return db.transaction(async (tx) => {
        const current = await tx
          .select({ id: productMedia.id })
          .from(productMedia)
          .where(eq(productMedia.productId, productId))
          .for("update");
        const known = new Set(current.map((r) => r.id));
        const exact = ids.length === known.size && new Set(ids).size === ids.length && ids.every((id) => known.has(id));
        if (!exact || ids.length === 0) return exact;
        const cases = sql.join(
          ids.map((id, index) => sql`when ${productMedia.id} = ${id}::uuid then ${index}::integer`),
          sql` `,
        );
        await tx
          .update(productMedia)
          .set({ sortOrder: sql`case ${cases} end` })
          .where(and(eq(productMedia.productId, productId), inArray(productMedia.id, ids)));
        return true;
      });
    },

    async updateAlt(productId: string, id: string, alt: string) {
      const updated = await db
        .update(productMedia)
        .set({ alt })
        .where(and(eq(productMedia.id, id), eq(productMedia.productId, productId)))
        .returning({ id: productMedia.id });
      return updated.length > 0;
    },

    async setKind(productId: string, id: string, kind: PhotoKind) {
      const updated = await db
        .update(productMedia)
        .set({ kind })
        .where(and(eq(productMedia.id, id), eq(productMedia.productId, productId)))
        .returning({ id: productMedia.id });
      return updated.length > 0;
    },

    async remove(productId: string, id: string) {
      const [removed] = await db
        .delete(productMedia)
        .where(and(eq(productMedia.id, id), eq(productMedia.productId, productId)))
        .returning({ cloudinaryId: productMedia.cloudinaryId });
      return removed ?? null;
    },
  };
}
