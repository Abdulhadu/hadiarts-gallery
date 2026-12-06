import { AppError } from "@/lib/errors";
import { crochet } from "./crochet";
import { painting } from "./painting";
import type { ProductTypeDefinition } from "./types";

const registry: readonly ProductTypeDefinition[] = [painting, crochet];

export function listProductTypes(): readonly ProductTypeDefinition[] {
  return registry;
}

export function getProductType(key: string): ProductTypeDefinition | undefined {
  return registry.find((type) => type.key === key);
}

export function parseAttributes(typeKey: string, input: unknown): Record<string, unknown> {
  const type = getProductType(typeKey);
  if (!type) throw new AppError("NOT_FOUND", `Unknown product type: ${typeKey}`);
  const parsed = type.attributes.safeParse(input);
  if (!parsed.success) {
    throw new AppError("VALIDATION", "Invalid product attributes", parsed.error.issues);
  }
  return parsed.data as Record<string, unknown>;
}

export type { ProductTypeDefinition } from "./types";
