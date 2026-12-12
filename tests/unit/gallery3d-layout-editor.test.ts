import { describe, expect, it } from "vitest";
import { checkLayout, editorRooms, MAX_FEATURED, type LayoutPainting } from "@/modules/gallery3d/layout-editor";

const cat = { portraits: "11111111-1111-4111-8111-111111111111", nature: "22222222-2222-4222-8222-222222222222" };
const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

function painting(n: number, room: keyof typeof cat, featured = false): LayoutPainting {
  return { id: id(n), title: `P${n}`, categoryId: cat[room], categorySlug: room, isFeatured: featured, thumbId: null };
}

const paintings = [
  painting(1, "portraits", true),
  painting(2, "portraits"),
  painting(3, "nature"),
  painting(4, "nature"),
];
const rooms = [
  { id: cat.portraits, slug: "portraits", title: "Portraits" },
  { id: cat.nature, slug: "nature", title: "Nature" },
];

describe("editorRooms", () => {
  it("uses the gallery order and the home-page featured paintings when nothing is saved", () => {
    const e = editorRooms(rooms, paintings, null);
    expect(e.rooms.map((r) => r.paintings.map((p) => p.title))).toEqual([
      ["P1", "P2"],
      ["P3", "P4"],
    ]);
    expect(e.featured).toEqual([id(1)]);
  });

  it("follows the saved order and puts newer paintings at the end", () => {
    const layout = { wings: [{ categoryId: cat.nature, productIds: [id(4)] }], featured: [id(3), id(99)] };
    const e = editorRooms(rooms, paintings, layout);
    expect(e.rooms[1]!.paintings.map((p) => p.title)).toEqual(["P4", "P3"]);
    expect(e.featured).toEqual([id(3)]);
  });

  it("keeps rooms without paintings so the editor can say so", () => {
    const e = editorRooms([...rooms, { id: id(77), slug: "abstract", title: "Abstract" }], paintings, null);
    expect(e.rooms[2]!.paintings).toEqual([]);
  });
});

describe("checkLayout", () => {
  const good = {
    wings: [
      { categoryId: cat.portraits, productIds: [id(2), id(1)] },
      { categoryId: cat.nature, productIds: [id(3), id(4)] },
    ],
    featured: [id(4)],
  };

  it("accepts a complete, valid order", () => {
    const r = checkLayout(good, paintings);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.data).toEqual(good);
  });

  it("rejects a painting placed in the wrong room", () => {
    const r = checkLayout({ ...good, wings: [{ categoryId: cat.portraits, productIds: [id(3)] }] }, paintings);
    expect(r.ok).toBe(false);
  });

  it("rejects a painting that is no longer published", () => {
    const r = checkLayout({ ...good, featured: [id(99)] }, paintings);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.error.message).toMatch(/reload/i);
  });

  it("rejects the same painting twice", () => {
    const r = checkLayout({ ...good, featured: [id(4), id(4)] }, paintings);
    expect(r.ok).toBe(false);
  });

  it(`allows at most ${MAX_FEATURED} featured paintings`, () => {
    const many = Array.from({ length: MAX_FEATURED + 1 }, (_, i) => painting(10 + i, "nature"));
    const r = checkLayout({ ...good, featured: many.map((p) => p.id) }, [...paintings, ...many]);
    expect(r.ok).toBe(false);
  });

  it("rejects malformed input", () => {
    expect(checkLayout({ wings: "x" }, paintings).ok).toBe(false);
    expect(checkLayout({ wings: [{ categoryId: "nope", productIds: [] }], featured: [] }, paintings).ok).toBe(false);
  });
});
