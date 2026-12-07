export const MIN_ZOOM = 1;
export const MAX_ZOOM = 4;

export type Point = { x: number; y: number };
export type Box = { width: number; height: number };

export function clampZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return MIN_ZOOM;
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom));
}

export function nextZoom(zoom: number, action: "in" | "out" | "toggle"): number {
  if (action === "toggle") return zoom > MIN_ZOOM ? MIN_ZOOM : 2;
  return clampZoom(zoom + (action === "in" ? 0.5 : -0.5));
}

export function step(index: number, delta: number, count: number): number {
  if (count <= 0) return 0;
  return (((index + delta) % count) + count) % count;
}

export function clampPan(pan: Point, zoom: number, box: Box): Point {
  const maxX = (box.width * (zoom - 1)) / 2;
  const maxY = (box.height * (zoom - 1)) / 2;
  return {
    x: Math.min(maxX, Math.max(-maxX, pan.x)) || 0,
    y: Math.min(maxY, Math.max(-maxY, pan.y)) || 0,
  };
}
