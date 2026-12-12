import { describe, expect, it } from "vitest";
import { buildGallery, solidEdges, type GalleryInput, type InputPainting, ROOM } from "@/modules/gallery3d/layout";
import { moveWithCollisions } from "@/modules/gallery3d/collision";

function painting(id: string, widthCm: number | null = 60, heightCm: number | null = 80): InputPainting {
  return {
    id,
    slug: `p-${id}`,
    title: `Painting ${id}`,
    widthCm,
    heightCm,
    imageWidth: 800,
    imageHeight: 1000,
    imageUrl: `https://img/${id}.jpg`,
    imageUrlSharp: `https://img/${id}-2048.jpg`,
    href: `/paintings/p-${id}`,
    label: "Oil on canvas",
    price: "$500",
    frame: "walnut",
  };
}

function input(overrides: Partial<GalleryInput> = {}): GalleryInput {
  return {
    featured: [painting("f1")],
    wings: [
      { slug: "portraits", title: "Portraits", paintings: [painting("a"), painting("b"), painting("c")] },
      { slug: "nature", title: "Nature", paintings: [painting("d", 120, 90)] },
    ],
    ...overrides,
  };
}

function overlaps(a: { min: number; max: number }, b: { min: number; max: number }) {
  return a.min < b.max - 1e-9 && b.min < a.max - 1e-9;
}

describe("buildGallery", () => {
  it("makes a lobby then one room per wing with paintings", () => {
    const g = buildGallery(input());
    expect(g.rooms.map((r) => r.id)).toEqual(["lobby", "portraits", "nature"]);
    expect(g.rooms[1]!.x0).toBe(g.rooms[0]!.x1);
  });

  it("skips categories without paintings", () => {
    const g = buildGallery(input({ wings: [{ slug: "abstract", title: "Abstract", paintings: [] }] }));
    expect(g.rooms.map((r) => r.id)).toEqual(["lobby"]);
  });

  it("hangs each painting at its true size in metres", () => {
    const d = buildGallery(input()).placements.find((p) => p.id === "d")!;
    expect(d.widthM).toBeCloseTo(1.2);
    expect(d.heightM).toBeCloseTo(0.9);
    expect(d.sizeKnown).toBe(true);
  });

  it("uses 60 cm tall at the photo's ratio when the size is missing", () => {
    const g = buildGallery(input({ featured: [painting("x", null, null)] }));
    const x = g.placements.find((p) => p.id === "x")!;
    expect(x.heightM).toBeCloseTo(0.6);
    expect(x.widthM).toBeCloseTo(0.48);
    expect(x.sizeKnown).toBe(false);
  });

  it("scales down a painting too big for the wall, keeping its ratio", () => {
    const g = buildGallery(input({ featured: [painting("big", 900, 300)] }));
    const big = g.placements.find((p) => p.id === "big")!;
    expect(big.heightM).toBeLessThanOrEqual(ROOM.maxPaintingHeight + 1e-9);
    expect(big.widthM / big.heightM).toBeCloseTo(3);
    expect(big.scaled).toBe(true);
  });

  it("places featured paintings in the lobby and every wing painting in its wing, once each", () => {
    const g = buildGallery(input());
    expect(g.placements.map((p) => p.id).sort()).toEqual(["a", "b", "c", "d", "f1"]);
    expect(g.placements.find((p) => p.id === "f1")!.roomId).toBe("lobby");
    expect(g.placements.find((p) => p.id === "b")!.roomId).toBe("portraits");
  });

  it("keeps every painting inside its room's wall without overlapping", () => {
    const many = Array.from({ length: 23 }, (_, i) => painting(`m${i}`, 50 + (i % 5) * 30, 70));
    const g = buildGallery(input({ wings: [{ slug: "abstract", title: "Abstract", paintings: many }] }));
    for (const room of g.rooms) {
      const onRoom = g.placements.filter((p) => p.roomId === room.id);
      for (const wall of ["north", "south"] as const) {
        const spans = onRoom
          .filter((p) => p.wall === wall)
          .map((p) => ({ min: p.x - p.widthM / 2, max: p.x + p.widthM / 2 }));
        for (const s of spans) {
          expect(s.min).toBeGreaterThanOrEqual(room.x0);
          expect(s.max).toBeLessThanOrEqual(room.x1);
        }
        for (let i = 0; i < spans.length; i++)
          for (let j = i + 1; j < spans.length; j++) expect(overlaps(spans[i]!, spans[j]!)).toBe(false);
      }
    }
  });

  it("makes a wing longer when it has more paintings", () => {
    const small = buildGallery(input()).rooms[1]!;
    const many = Array.from({ length: 20 }, (_, i) => painting(`m${i}`));
    const big = buildGallery(input({ wings: [{ slug: "portraits", title: "Portraits", paintings: many }] })).rooms[1]!;
    expect(big.x1 - big.x0).toBeGreaterThan(small.x1 - small.x0);
  });

  it("hangs north paintings facing into the room and south ones facing back", () => {
    const g = buildGallery(input());
    for (const p of g.placements) {
      expect(p.y).toBeCloseTo(ROOM.eyeLevel);
      if (p.wall === "north") {
        expect(p.z).toBeCloseTo(-ROOM.depth / 2 + ROOM.wallOffset);
        expect(p.rotationY).toBe(0);
      } else {
        expect(p.z).toBeCloseTo(ROOM.depth / 2 - ROOM.wallOffset);
        expect(p.rotationY).toBeCloseTo(Math.PI);
      }
    }
  });

  it("leaves a doorway in each wall between rooms and closes the ends", () => {
    const g = buildGallery(input());
    const between = g.walls.filter((w) => w.x1 === w.x2 && w.x1 === g.rooms[1]!.x0);
    expect(between).toHaveLength(2);
    for (const w of between) expect(Math.min(w.z1, w.z2) > 0 || Math.max(w.z1, w.z2) < 0).toBe(true);
    const ends = g.walls.filter((w) => w.x1 === w.x2 && (w.x1 === g.rooms[0]!.x0 || w.x1 === g.rooms.at(-1)!.x1));
    expect(ends).toHaveLength(2);
  });

  it("hangs paintings in front of the wall surface, not inside the wall", () => {
    expect(ROOM.wallOffset).toBeGreaterThan(ROOM.wallThickness / 2);
  });

  it("alternates dark and light rooms, starting with a dark entrance", () => {
    const three = input({
      wings: [
        { slug: "portraits", title: "Portraits", paintings: [painting("a")] },
        { slug: "abstract", title: "Abstract", paintings: [painting("b")] },
        { slug: "nature", title: "Nature", paintings: [painting("c")] },
      ],
    });
    expect(buildGallery(three).rooms.map((r) => r.tone)).toEqual(["dark", "light", "dark", "light"]);
  });

  it("gives each room its own long walls so they can be coloured", () => {
    const g = buildGallery(input());
    for (const room of g.rooms) {
      const long = g.walls.filter((w) => w.roomId === room.id && w.z1 === w.z2);
      expect(long).toHaveLength(2);
      for (const w of long) {
        expect(Math.min(w.x1, w.x2)).toBe(room.x0);
        expect(Math.max(w.x1, w.x2)).toBe(room.x1);
      }
    }
  });

  it("orders the tour lobby first, then wings in order", () => {
    const g = buildGallery(input());
    expect(g.tour).toEqual(["f1", "a", "b", "c", "d"]);
  });

  it("spawns in the lobby and is the same for the same input", () => {
    const g = buildGallery(input());
    expect(g.spawn.x).toBeGreaterThan(g.rooms[0]!.x0);
    expect(g.spawn.x).toBeLessThan(g.rooms[0]!.x1);
    expect(buildGallery(input())).toEqual(g);
  });

  it("puts a bench in the middle of each wing and none in the entrance", () => {
    const g = buildGallery(input());
    expect(g.benches.map((b) => b.roomId)).toEqual(["portraits", "nature"]);
    for (const b of g.benches) {
      const room = g.rooms.find((r) => r.id === b.roomId)!;
      expect(b.x).toBeCloseTo((room.x0 + room.x1) / 2);
      expect(b.z).toBeCloseTo(ROOM.benchOffset);
    }
  });

  it("keeps the walkway between doorways clear of benches", () => {
    const g = buildGallery(input());
    const walker = 0.35;
    for (const b of g.benches) {
      expect(b.z - b.depth / 2).toBeGreaterThan(ROOM.doorHalfWidth - walker);
      expect(b.z + b.depth / 2).toBeLessThan(ROOM.depth / 2 - 2 + walker);
    }
  });

  it("does not let the visitor walk through a bench", () => {
    const g = buildGallery(input());
    const bench = g.benches[0]!;
    const start = { x: bench.x, z: bench.z - 1 };
    const end = moveWithCollisions(start, { x: 0, z: 3 }, solidEdges(g));
    expect(end.z).toBeLessThan(bench.z - bench.depth / 2);
  });

  it("handles 300 paintings", () => {
    const many = Array.from({ length: 300 }, (_, i) => painting(`n${i}`));
    const g = buildGallery({ featured: [], wings: [{ slug: "nature", title: "Nature", paintings: many }] });
    expect(g.placements).toHaveLength(300);
  });
});
