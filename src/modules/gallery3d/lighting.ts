export const SPOT_COUNT = 6;

type Hung = { id: string; x: number; y: number; z: number; rotationY: number; widthM: number; heightM: number };

export type FrameStyle = "gold" | "black" | "walnut";

export const FRAME_FINISH: Record<FrameStyle, { color: string; metalness: number; roughness: number }> = {
  gold: { color: "#b8913f", metalness: 0.85, roughness: 0.32 },
  black: { color: "#141210", metalness: 0.1, roughness: 0.25 },
  walnut: { color: "#4a2f1d", metalness: 0, roughness: 0.55 },
};

export function nearestSpots<T extends Hung>(paintings: T[], x: number, count = SPOT_COUNT): T[] {
  return [...paintings]
    .sort((a, b) => Math.abs(a.x - x) - Math.abs(b.x - x) || a.id.localeCompare(b.id))
    .slice(0, count);
}

export type PictureLight = {
  lamp: { x: number; y: number; z: number };
  target: { x: number; y: number; z: number };
  angle: number;
};

const LAMP_ABOVE = 0.22;
const LAMP_OUT = 0.32;

export function pictureLight(p: Hung): PictureLight {
  const out = Math.cos(p.rotationY) > 0 ? 1 : -1;
  const lampY = p.y + p.heightM / 2 + LAMP_ABOVE;
  const reach = Math.hypot(lampY - p.y, LAMP_OUT);
  const angle = Math.min(Math.PI / 3, Math.atan((Math.max(p.widthM, p.heightM) * 0.6) / reach));
  return {
    lamp: { x: p.x, y: lampY, z: p.z + out * LAMP_OUT },
    target: { x: p.x, y: p.y, z: p.z },
    angle,
  };
}
