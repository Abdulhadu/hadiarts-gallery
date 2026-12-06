export type Orientation = "square" | "portrait" | "landscape";

const SQUARE_TOLERANCE = 1.05;

export function orientationOf(width: number, height: number): Orientation {
  const long = Math.max(width, height);
  const short = Math.min(width, height);
  if (long <= short * SQUARE_TOLERANCE) return "square";
  return height > width ? "portrait" : "landscape";
}

export const ORIENTATION_LABEL: Record<Orientation, string> = {
  square: "Square",
  portrait: "Portrait (vertical)",
  landscape: "Landscape (horizontal)",
};
