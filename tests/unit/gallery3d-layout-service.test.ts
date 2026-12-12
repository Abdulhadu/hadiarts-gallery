import { describe, expect, it } from "vitest";
import type { GalleryLayout } from "@/db/schema/content";
import type { LayoutPainting } from "@/modules/gallery3d/layout-editor";
import { createGalleryLayoutService, layoutFromForm } from "@/modules/gallery3d/layout-service";

const room = "11111111-1111-4111-8111-111111111111";
const a = "00000000-0000-4000-8000-000000000001";
const b = "00000000-0000-4000-8000-000000000002";
const paintings: LayoutPainting[] = [
  { id: a, title: "A", categoryId: room, categorySlug: "nature", isFeatured: false, thumbId: null },
  { id: b, title: "B", categoryId: room, categorySlug: "nature", isFeatured: false, thumbId: null },
];

function store() {
  const saved: GalleryLayout[] = [];
  return {
    saved,
    rooms: async () => [{ id: room, slug: "nature", title: "Nature" }],
    paintings: async () => paintings,
    latest: async () => saved.at(-1) ?? null,
    publish: async (l: GalleryLayout) => {
      saved.push(l);
    },
  };
}

describe("layoutFromForm", () => {
  it("reads each room's order and the featured wall from the form", () => {
    const form = new FormData();
    form.set(`room:${room}`, `${b},${a}`);
    form.set("featured", a);
    expect(layoutFromForm(form)).toEqual({ wings: [{ categoryId: room, productIds: [b, a] }], featured: [a] });
  });

  it("treats empty fields as empty lists", () => {
    const form = new FormData();
    form.set(`room:${room}`, "");
    form.set("featured", "");
    expect(layoutFromForm(form)).toEqual({ wings: [{ categoryId: room, productIds: [] }], featured: [] });
  });
});

describe("gallery layout service", () => {
  it("saves a valid order and shows it next time", async () => {
    const s = store();
    const service = createGalleryLayoutService(s);
    const result = await service.save({ wings: [{ categoryId: room, productIds: [b, a] }], featured: [] });
    expect(result.ok).toBe(true);
    const editor = await service.editor();
    expect(editor.ok && editor.data.rooms[0]!.paintings.map((p) => p.title)).toEqual(["B", "A"]);
  });

  it("refuses an invalid order and saves nothing", async () => {
    const s = store();
    const result = await createGalleryLayoutService(s).save({ wings: [], featured: [a, a] });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("VALIDATION");
    expect(s.saved).toHaveLength(0);
  });
});
