export const SHARP_WITHIN = 4;
export const LOAD_WITHIN = 16;
export const DROP_BEYOND = 28;

export type TextureAction = "sharp" | "load" | "keep" | "drop";

export function textureAction(distance: number): TextureAction {
  if (distance < SHARP_WITHIN) return "sharp";
  if (distance < LOAD_WITHIN) return "load";
  return distance > DROP_BEYOND ? "drop" : "keep";
}

const DPR_MIN = 0.75;
const DPR_STEP = 0.25;

export function nextDpr(current: number, fps: number, max = 1.5): number {
  if (fps < 30) return Math.max(DPR_MIN, current - (current > 1 ? current - 1 : DPR_STEP));
  if (fps > 55) return Math.min(max, current + DPR_STEP);
  return current;
}
