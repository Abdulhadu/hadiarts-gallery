import { z } from "@/lib/zod";
import type { ProductTypeDefinition } from "./types";

export const crochetAttributes = z.object({
  material: z.string().min(2).max(80),
  yarn: z.string().min(2).max(80),
  widthCm: z.number().positive().max(400),
  heightCm: z.number().positive().max(400),
  depthCm: z.number().positive().max(400).optional(),
  colours: z.array(z.string().min(1).max(30)).max(12),
  stock: z.number().int().min(0),
});

export type CrochetAttributes = z.infer<typeof crochetAttributes>;

export const crochet: ProductTypeDefinition<typeof crochetAttributes> = {
  key: "crochet",
  name: "Crochet",
  displayMode: "shelf",
  enabledByDefault: false,
  attributes: crochetAttributes,
  fields: [
    { name: "material", label: "Material", kind: "text" },
    { name: "yarn", label: "Yarn", kind: "text" },
    { name: "widthCm", label: "Width (cm)", kind: "number" },
    { name: "heightCm", label: "Height (cm)", kind: "number" },
    { name: "depthCm", label: "Depth (cm)", kind: "number" },
    { name: "colours", label: "Colours", kind: "list" },
    { name: "stock", label: "Stock", kind: "number" },
  ],
};
