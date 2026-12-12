import type { FrameStyle } from "./lighting";

export const ROOM = {
  depth: 8,
  height: 3.5,
  eyeLevel: 1.55,
  wallThickness: 0.2,
  wallOffset: 0.12,
  gap: 0.8,
  margin: 1.2,
  minLength: 8,
  lobbyMinLength: 10,
  doorHalfWidth: 1,
  maxPaintingHeight: 2.2,
  maxPaintingWidth: 4,
  unknownHeight: 0.6,
  benchLength: 1.8,
  benchDepth: 0.5,
  benchOffset: 1.3,
} as const;

export type InputPainting = {
  id: string;
  slug: string;
  title: string;
  widthCm: number | null;
  heightCm: number | null;
  imageWidth: number;
  imageHeight: number;
  imageUrl: string;
  imageUrlSharp: string;
  href: string;
  label: string;
  price: string;
  frame: FrameStyle;
};

export type GalleryInput = {
  featured: InputPainting[];
  wings: { slug: string; title: string; paintings: InputPainting[] }[];
};

export type RoomTone = "dark" | "light";
export type Room = { id: string; title: string; x0: number; x1: number; tone: RoomTone };
export type Wall = { x1: number; z1: number; x2: number; z2: number; roomId?: string; otherRoomId?: string };
export type WallSide = "north" | "south";

export type Placement = InputPainting & {
  roomId: string;
  wall: WallSide;
  x: number;
  y: number;
  z: number;
  rotationY: number;
  widthM: number;
  heightM: number;
  sizeKnown: boolean;
  scaled: boolean;
};

export type Bench = { roomId: string; x: number; z: number; length: number; depth: number };

export type Gallery = {
  rooms: Room[];
  walls: Wall[];
  benches: Bench[];
  placements: Placement[];
  tour: string[];
  spawn: { x: number; z: number; yaw: number };
};

type Sized = { painting: InputPainting; widthM: number; heightM: number; sizeKnown: boolean; scaled: boolean };

function positive(value: number | null): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function sizeOf(painting: InputPainting): Sized {
  const sizeKnown = positive(painting.widthCm) && positive(painting.heightCm);
  const ratio = painting.imageWidth > 0 && painting.imageHeight > 0 ? painting.imageWidth / painting.imageHeight : 1;
  let widthM = sizeKnown ? painting.widthCm! / 100 : ROOM.unknownHeight * ratio;
  let heightM = sizeKnown ? painting.heightCm! / 100 : ROOM.unknownHeight;
  const shrink = Math.min(1, ROOM.maxPaintingHeight / heightM, ROOM.maxPaintingWidth / widthM);
  widthM *= shrink;
  heightM *= shrink;
  return { painting, widthM, heightM, sizeKnown, scaled: shrink < 1 };
}

function rowLength(items: Sized[]): number {
  if (items.length === 0) return 0;
  return items.reduce((sum, s) => sum + s.widthM, 0) + ROOM.gap * (items.length - 1) + ROOM.margin * 2;
}

function splitWalls(items: Sized[]): Record<WallSide, Sized[]> {
  const total = items.reduce((sum, s) => sum + s.widthM, 0);
  const north: Sized[] = [];
  let used = 0;
  let i = 0;
  while (i < items.length && used < total / 2) {
    used += items[i]!.widthM;
    north.push(items[i]!);
    i++;
  }
  return { north, south: items.slice(i) };
}

function hang(room: Room, side: WallSide, items: Sized[]): Placement[] {
  const length = room.x1 - room.x0;
  let cursor = room.x0 + (length - rowLength(items)) / 2 + ROOM.margin;
  const z = side === "north" ? -ROOM.depth / 2 + ROOM.wallOffset : ROOM.depth / 2 - ROOM.wallOffset;
  return items.map((s) => {
    const x = cursor + s.widthM / 2;
    cursor += s.widthM + ROOM.gap;
    return {
      ...s.painting,
      roomId: room.id,
      wall: side,
      x,
      y: ROOM.eyeLevel,
      z,
      rotationY: side === "north" ? 0 : Math.PI,
      widthM: s.widthM,
      heightM: s.heightM,
      sizeKnown: s.sizeKnown,
      scaled: s.scaled,
    };
  });
}

function crossWall(x: number, door: boolean, roomId: string, otherRoomId?: string): Wall[] {
  const half = ROOM.depth / 2;
  const tag = otherRoomId ? { roomId, otherRoomId } : { roomId };
  if (!door) return [{ x1: x, z1: -half, x2: x, z2: half, ...tag }];
  return [
    { x1: x, z1: -half, x2: x, z2: -ROOM.doorHalfWidth, ...tag },
    { x1: x, z1: ROOM.doorHalfWidth, x2: x, z2: half, ...tag },
  ];
}

export function buildGallery(input: GalleryInput): Gallery {
  const groups = [
    {
      id: "lobby",
      title: input.featured.length > 0 ? "Featured" : "Entrance",
      min: ROOM.lobbyMinLength,
      items: input.featured,
    },
    ...input.wings
      .filter((w) => w.paintings.length > 0)
      .map((w) => ({ id: w.slug, title: w.title, min: ROOM.minLength, items: w.paintings })),
  ];
  const rooms: Room[] = [];
  const placements: Placement[] = [];
  const tour: string[] = [];
  let x = 0;
  for (const group of groups) {
    const sized = group.items.map(sizeOf);
    const walls = splitWalls(sized);
    const length = Math.max(group.min, rowLength(walls.north), rowLength(walls.south));
    const tone: RoomTone = rooms.length % 2 === 0 ? "dark" : "light";
    const room: Room = { id: group.id, title: group.title, x0: x, x1: x + length, tone };
    rooms.push(room);
    placements.push(...hang(room, "north", walls.north), ...hang(room, "south", walls.south));
    tour.push(...group.items.map((p) => p.id));
    x += length;
  }
  const half = ROOM.depth / 2;
  const first = rooms[0]!;
  const last = rooms.at(-1)!;
  const walls: Wall[] = [
    ...rooms.flatMap((r) => [
      { x1: r.x0, z1: -half, x2: r.x1, z2: -half, roomId: r.id },
      { x1: r.x0, z1: half, x2: r.x1, z2: half, roomId: r.id },
    ]),
    ...crossWall(0, false, first.id),
    ...rooms.slice(1).flatMap((r, i) => crossWall(r.x0, true, r.id, rooms[i]!.id)),
    ...crossWall(x, false, last.id),
  ];
  const benches: Bench[] = rooms.slice(1).map((r) => ({
    roomId: r.id,
    x: (r.x0 + r.x1) / 2,
    z: ROOM.benchOffset,
    length: ROOM.benchLength,
    depth: ROOM.benchDepth,
  }));
  const lobby = rooms[0]!;
  return { rooms, walls, benches, placements, tour, spawn: { x: lobby.x0 + 2, z: 0, yaw: 0 } };
}

export function solidEdges(gallery: Gallery): Wall[] {
  const edges = gallery.benches.flatMap((b) => {
    const x0 = b.x - b.length / 2;
    const x1 = b.x + b.length / 2;
    const z0 = b.z - b.depth / 2;
    const z1 = b.z + b.depth / 2;
    return [
      { x1: x0, z1: z0, x2: x1, z2: z0 },
      { x1: x1, z1: z0, x2: x1, z2: z1 },
      { x1: x1, z1: z1, x2: x0, z2: z1 },
      { x1: x0, z1: z1, x2: x0, z2: z0 },
    ];
  });
  return [...gallery.walls, ...edges];
}
