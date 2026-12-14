import type { Orientation } from "@/modules/media/orientation";

export type ParsedPaintingName = {
  category: "nature" | "abstract" | "portraits" | "calligraphy" | null;
  orientation: Orientation | null;
  widthCm: number | null;
  heightCm: number | null;
};

const ORIENTATION: Record<string, Orientation> = {
  horizental: "landscape",
  horizontal: "landscape",
  vertical: "portrait",
  square: "square",
};

const CATEGORY: Record<string, ParsedPaintingName["category"]> = {
  landscape: "nature",
  nature: "nature",
  abstract: "abstract",
  portrait: "portraits",
  portraits: "portraits",
  calligraphy: "calligraphy",
};

export function parsePaintingFilename(filename: string): ParsedPaintingName {
  const base = filename.toLowerCase().replace(/\.[a-z0-9]+$/, "");
  const words = base.split(/[_\s-]+/);
  const orientation = words.map((w) => ORIENTATION[w]).find(Boolean) ?? null;
  const category = words.map((w) => CATEGORY[w]).find(Boolean) ?? null;
  const size = base.match(/(\d+(?:\.\d+)?)_x_(\d+(?:\.\d+)?)/);
  if (!size || !orientation) return { category, orientation, widthCm: null, heightCm: null };
  const a = Number(size[1]);
  const b = Number(size[2]);
  const long = Math.max(a, b);
  const short = Math.min(a, b);
  if (orientation === "landscape") return { category, orientation, widthCm: long, heightCm: short };
  if (orientation === "portrait") return { category, orientation, widthCm: short, heightCm: long };
  return { category, orientation, widthCm: a, heightCm: b };
}
