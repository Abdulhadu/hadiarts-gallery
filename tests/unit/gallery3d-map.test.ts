import { describe, expect, it } from "vitest";
import { buildGallery, ROOM, type InputPainting } from "@/modules/gallery3d/layout";
import { mapShapes, roomEntry, toMap } from "@/modules/gallery3d/map";

const p = (id: string): InputPainting => ({
  id,
  slug: id,
  title: id,
  widthCm: 60,
  heightCm: 80,
  imageWidth: 600,
  imageHeight: 800,
  imageUrl: "",
  imageUrlSharp: "",
  href: "",
  label: "",
  price: "",
  frame: "walnut",
});

const gallery = buildGallery({
  featured: [p("f")],
  wings: [
    { slug: "portraits", title: "Portraits", paintings: [p("a"), p("b")] },
    { slug: "nature", title: "Nature", paintings: [p("c")] },
  ],
});

describe("mapShapes", () => {
  it("lays the rooms side by side across the full map width", () => {
    const m = mapShapes(gallery, 200);
    expect(m.rooms.map((r) => r.id)).toEqual(["lobby", "portraits", "nature"]);
    expect(m.rooms[0]!.left).toBe(0);
    const last = m.rooms.at(-1)!;
    expect(last.left + last.width).toBeCloseTo(200);
    expect(m.height).toBeCloseTo((ROOM.depth / gallery.rooms.at(-1)!.x1) * 200);
  });

  it("puts a dot for every painting on its wall edge", () => {
    const m = mapShapes(gallery, 200);
    expect(m.dots).toHaveLength(4);
    for (const d of m.dots) expect(d.top < 2 || d.top > m.height - 2).toBe(true);
  });
});

describe("toMap", () => {
  it("maps the middle of the building to the middle of the map", () => {
    const length = gallery.rooms.at(-1)!.x1;
    const pt = toMap({ x: length / 2, z: 0 }, gallery, 200);
    expect(pt.left).toBeCloseTo(100);
    expect(pt.top).toBeCloseTo(mapShapes(gallery, 200).height / 2);
  });
});

describe("roomEntry", () => {
  it("stands just inside the room's doorway, looking into the room", () => {
    const room = gallery.rooms[1]!;
    const v = roomEntry(room);
    expect(v.x).toBeGreaterThan(room.x0);
    expect(v.x).toBeLessThan(room.x1);
    expect(v.z).toBe(0);
    expect(-Math.sin(v.yaw)).toBeCloseTo(1);
  });
});
