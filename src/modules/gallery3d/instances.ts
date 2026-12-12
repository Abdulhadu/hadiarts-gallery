import { pictureLight, type FrameStyle } from "./lighting";

export const FRAME_WIDTH = 0.07;
export const FRAME_DEPTH = 0.05;
export const LIP = 0.018;
export const LIP_DEPTH = 0.006;

export type Part = { position: [number, number, number]; rotationY: number; scale: [number, number, number] };

type Hung = {
  id: string;
  x: number;
  y: number;
  z: number;
  rotationY: number;
  widthM: number;
  heightM: number;
  frame: FrameStyle;
};

function place(p: Hung, up: number, out: number, scale: Part["scale"]): Part {
  return {
    position: [p.x + Math.sin(p.rotationY) * out, p.y + up, p.z + Math.cos(p.rotationY) * out],
    rotationY: p.rotationY,
    scale,
  };
}

export function lampWidth(widthM: number): number {
  return Math.min(0.9, Math.max(0.3, widthM * 0.55));
}

export function paintingParts(paintings: Hung[]) {
  const frames: Record<FrameStyle, Part[]> = { gold: [], black: [], walnut: [] };
  const lips: Part[] = [];
  const lamps: Part[] = [];
  const washes: Part[] = [];
  for (const p of paintings) {
    const w = p.widthM;
    const h = p.heightM;
    frames[p.frame].push(place(p, 0, FRAME_DEPTH / 2, [w + FRAME_WIDTH * 2, h + FRAME_WIDTH * 2, FRAME_DEPTH]));
    lips.push(place(p, 0, FRAME_DEPTH, [w + LIP * 2, h + LIP * 2, LIP_DEPTH]));
    const light = pictureLight(p);
    lamps.push(place(p, light.lamp.y - p.y, Math.abs(light.lamp.z - p.z), [lampWidth(w), 1, 1]));
    washes.push(place(p, -0.05, 0.004, [w * 1.9 + 0.7, h * 1.6 + 0.9, 1]));
  }
  return { frames, lips, lamps, washes };
}
