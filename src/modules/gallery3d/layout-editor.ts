import { z } from "@/lib/zod";
import type { GalleryLayout } from "@/db/schema/content";

export const MAX_FEATURED = 8;
const MAX_PER_ROOM = 300;

export type LayoutPainting = {
  id: string;
  title: string;
  categoryId: string;
  categorySlug: string;
  isFeatured: boolean;
  thumbId: string | null;
};

export type LayoutRoom = { id: string; slug: string; title: string };

export type EditorData = {
  rooms: (LayoutRoom & { paintings: LayoutPainting[] })[];
  featured: string[];
};

function ordered(items: LayoutPainting[], order: string[]): LayoutPainting[] {
  const rank = new Map(order.map((id, i) => [id, i]));
  return items
    .map((item, i) => ({ item, key: rank.get(item.id) ?? order.length + i }))
    .sort((a, b) => a.key - b.key)
    .map((x) => x.item);
}

export function editorRooms(
  rooms: LayoutRoom[],
  paintings: LayoutPainting[],
  layout: GalleryLayout | null,
): EditorData {
  const known = new Set(paintings.map((p) => p.id));
  const order = layout ? layout.wings.flatMap((w) => w.productIds) : [];
  return {
    rooms: rooms.map((room) => ({
      ...room,
      paintings: ordered(
        paintings.filter((p) => p.categoryId === room.id),
        order,
      ),
    })),
    featured: layout
      ? layout.featured.filter((id) => known.has(id))
      : paintings.filter((p) => p.isFeatured).map((p) => p.id),
  };
}

const layoutSchema = z.object({
  wings: z.array(z.object({ categoryId: z.uuid(), productIds: z.array(z.uuid()).max(MAX_PER_ROOM) })).max(20),
  featured: z.array(z.uuid()).max(MAX_FEATURED, `The featured wall holds at most ${MAX_FEATURED} paintings.`),
});

export type Check<T> = { ok: true; data: T } | { ok: false; error: { message: string } };

function fail(message: string): Check<never> {
  return { ok: false, error: { message } };
}

export function checkLayout(input: unknown, paintings: LayoutPainting[]): Check<GalleryLayout> {
  const parsed = layoutSchema.safeParse(input);
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "The gallery order is not valid.");
  const layout = parsed.data;
  const byId = new Map(paintings.map((p) => [p.id, p]));
  const stale = "A painting changed since this page opened. Reload the page and try again.";
  const placed = layout.wings.flatMap((w) => w.productIds);
  if (new Set(placed).size !== placed.length) return fail("A painting is listed twice.");
  if (new Set(layout.featured).size !== layout.featured.length)
    return fail("A painting is on the featured wall twice.");
  for (const wing of layout.wings)
    for (const id of wing.productIds) {
      const painting = byId.get(id);
      if (!painting) return fail(stale);
      if (painting.categoryId !== wing.categoryId) return fail("A painting is in the wrong room.");
    }
  if (layout.featured.some((id) => !byId.has(id))) return fail(stale);
  return { ok: true, data: layout };
}
