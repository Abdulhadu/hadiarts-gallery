export const SHARP_WITHIN = 4;
export const LOAD_WITHIN = 16;
export const DROP_BEYOND = 28;

export type TextureAction = "sharp" | "load" | "keep" | "drop";

export function textureAction(distance: number): TextureAction {
  if (distance < SHARP_WITHIN) return "sharp";
  if (distance < LOAD_WITHIN) return "load";
  return distance > DROP_BEYOND ? "drop" : "keep";
}

export type TextureBudget = { loaded: number; sharp: number };
export type TextureProfile = TextureBudget & { normalPx: number; sharpPx: number };

const KEEP_EXTRA = 8;

const VIEW_COS = 0.5;
const IN_VIEW = 0.5;
const OUT_OF_VIEW = 1.6;
const LOAD_SCORE = 20;
const KEEP_BEYOND = 40;

export function planTextures(
  paintings: readonly { id: string; x: number; z: number }[],
  player: { x: number; z: number; yaw: number },
  budget: TextureBudget,
): Map<string, TextureAction> {
  const fx = -Math.sin(player.yaw);
  const fz = -Math.cos(player.yaw);
  const ranked = paintings
    .map((p) => {
      const dx = p.x - player.x;
      const dz = p.z - player.z;
      const d = Math.hypot(dx, dz);
      const seen = d < 3 || (dx * fx + dz * fz) / d > VIEW_COS;
      return { id: p.id, d, score: d * (seen ? IN_VIEW : OUT_OF_VIEW) };
    })
    .sort((a, b) => a.score - b.score || a.id.localeCompare(b.id));
  const plan = new Map<string, TextureAction>();
  ranked.forEach(({ id, d, score }, rank) => {
    if (rank < budget.sharp && d < SHARP_WITHIN) plan.set(id, "sharp");
    else if (rank < budget.loaded && score < LOAD_SCORE) plan.set(id, "load");
    else if (rank < budget.loaded + KEEP_EXTRA && d <= KEEP_BEYOND) plan.set(id, "keep");
    else plan.set(id, "drop");
  });
  return plan;
}

export function textureProfile(device: { coarse: boolean; width: number }): TextureProfile {
  if (device.coarse && device.width < 1100) return { loaded: 16, sharp: 2, normalPx: 512, sharpPx: 1024 };
  return { loaded: 32, sharp: 4, normalPx: 1024, sharpPx: 2048 };
}

export function sizedTextureUrl(url: string, px: number): string {
  return url.replace(/c_limit,w_\d+(,h_\d+)?/, `c_limit,w_${px},h_${px}`);
}

const DPR_MIN = 0.75;
const DPR_STEP = 0.25;

export function nextDpr(current: number, fps: number, max = 1.5): number {
  if (fps < 30) return Math.max(DPR_MIN, current - (current > 1 ? current - 1 : DPR_STEP));
  if (fps > 55) return Math.min(max, current + DPR_STEP);
  return current;
}

export type FpsWindow = { count: number; time: number };

const IDLE_GAP = 0.25;
const WINDOW_SECONDS = 2;

export function sampleFps(window: FpsWindow, delta: number): { window: FpsWindow; fps: number | null } {
  if (delta > IDLE_GAP) return { window, fps: null };
  const next = { count: window.count + 1, time: window.time + delta };
  if (next.time < WINDOW_SECONDS) return { window: next, fps: null };
  return { window: { count: 0, time: 0 }, fps: next.count / next.time };
}
