import type { Viewpoint } from "./collision";
import { ROOM, type Gallery, type Room } from "./layout";

export type MapRoom = { id: string; title: string; tone: Room["tone"]; left: number; width: number };
export type MapDot = { id: string; left: number; top: number };

function length(gallery: Gallery): number {
  return gallery.rooms.at(-1)?.x1 ?? 1;
}

export function toMap(p: { x: number; z: number }, gallery: Gallery, width: number): { left: number; top: number } {
  const scale = width / length(gallery);
  return { left: p.x * scale, top: (p.z + ROOM.depth / 2) * scale };
}

export function mapShapes(gallery: Gallery, width: number) {
  const scale = width / length(gallery);
  return {
    height: ROOM.depth * scale,
    rooms: gallery.rooms.map((r) => ({
      id: r.id,
      title: r.title,
      tone: r.tone,
      left: r.x0 * scale,
      width: (r.x1 - r.x0) * scale,
    })),
    dots: gallery.placements.map((p) => ({
      id: p.id,
      left: p.x * scale,
      top: p.wall === "north" ? 0 : ROOM.depth * scale,
    })),
  };
}

const ENTRY_STEP = 1.5;

export function roomEntry(room: Room): Viewpoint {
  return { x: room.x0 + ENTRY_STEP, z: 0, yaw: -Math.PI / 2 };
}
