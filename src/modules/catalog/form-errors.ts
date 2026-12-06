import type { Failure } from "@/lib/errors";

export type FieldErrors = Partial<Record<string, string>>;

const MESSAGES: Record<string, string> = {
  title: "Enter a title of 2 to 160 characters",
  categoryId: "Choose a category",
  priceCents: "Enter a price like 450 or 450.50",
  currency: "Use a 3-letter currency code like USD",
  summary: "Keep the short description under 300 characters",
  medium: "Enter the medium, for example Oil on canvas",
  widthCm: "Enter the width in centimetres",
  heightCm: "Enter the height in centimetres",
  year: "Enter the year it was painted",
  frame: "Choose a frame",
  sortOrder: "Enter a whole number",
};

const FIELD_FOR: Record<string, string> = { priceCents: "price" };

export function fieldErrors(failure: Failure): FieldErrors {
  if (failure.code !== "VALIDATION" || !Array.isArray(failure.details)) return {};
  const errors: FieldErrors = {};
  for (const issue of failure.details as { path?: unknown[] }[]) {
    const key = issue.path?.map(String).find((part) => part in MESSAGES);
    if (!key) continue;
    errors[FIELD_FOR[key] ?? key] ??= MESSAGES[key];
  }
  return errors;
}
