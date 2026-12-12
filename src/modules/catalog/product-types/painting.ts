import { z } from "@/lib/zod";
import type { ProductTypeDefinition } from "./types";

export const FRAMES = ["walnut", "gold", "black", "none"] as const;

export const paintingAttributes = z.object({
  medium: z.string().min(2).max(80),
  widthCm: z.number().positive().max(400),
  heightCm: z.number().positive().max(400),
  year: z.number().int().min(1990).max(2100).optional(),
  frame: z.enum(FRAMES).default("none"),
});

export type PaintingAttributes = z.infer<typeof paintingAttributes>;

export const painting: ProductTypeDefinition<typeof paintingAttributes> = {
  key: "painting",
  name: "Painting",
  displayMode: "wall",
  enabledByDefault: true,
  attributes: paintingAttributes,
  fields: [
    { name: "medium", label: "Medium", kind: "text" },
    { name: "widthCm", label: "Width (cm)", kind: "number" },
    { name: "heightCm", label: "Height (cm)", kind: "number" },
    { name: "year", label: "Year", kind: "number" },
    { name: "frame", label: "Frame", kind: "select", options: FRAMES },
  ],
};

export function paintingWallSizeM(size: Pick<PaintingAttributes, "widthCm" | "heightCm">) {
  return { width: size.widthCm / 100, height: size.heightCm / 100 };
}
