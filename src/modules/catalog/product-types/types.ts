import type { z } from "@/lib/zod";

export type DisplayMode = "wall" | "shelf";

export type AttributeField = {
  name: string;
  label: string;
  kind: "text" | "number" | "select" | "list";
  options?: readonly string[];
};

export type ProductTypeDefinition<S extends z.ZodType = z.ZodType> = {
  key: string;
  name: string;
  displayMode: DisplayMode;
  enabledByDefault: boolean;
  attributes: S;
  fields: readonly AttributeField[];
};
