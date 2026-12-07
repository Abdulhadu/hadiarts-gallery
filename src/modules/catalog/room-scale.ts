export const WALL = { widthCm: 300, heightCm: 250 } as const;

const MAX_WIDTH_PCT = 90;
const MAX_HEIGHT_PCT = 60;

export type RoomScale = { widthPct: number; heightPct: number; capped: boolean };

function positive(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

export function roomScale(attributes: Record<string, unknown>): RoomScale | null {
  const { widthCm, heightCm } = attributes;
  if (!positive(widthCm) || !positive(heightCm)) return null;
  const widthPct = (widthCm / WALL.widthCm) * 100;
  const heightPct = (heightCm / WALL.heightCm) * 100;
  const shrink = Math.min(1, MAX_WIDTH_PCT / widthPct, MAX_HEIGHT_PCT / heightPct);
  return { widthPct: widthPct * shrink, heightPct: heightPct * shrink, capped: shrink < 1 };
}
