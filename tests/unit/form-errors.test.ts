import { describe, expect, it } from "vitest";
import { productInput } from "@/modules/catalog/product-input";
import { parseAttributes } from "@/modules/catalog/product-types";
import { fieldErrors } from "@/modules/catalog/form-errors";
import type { AppError } from "@/lib/errors";

function failure(details: unknown) {
  return { code: "VALIDATION" as const, message: "x", status: 400, requestId: "r", details };
}

describe("fieldErrors", () => {
  it("maps product issues to friendly messages on the form's field names", () => {
    const parsed = productInput.safeParse({ typeKey: "painting", categoryId: "nope", title: "", priceCents: -1 });
    const errors = fieldErrors(failure(parsed.error?.issues));
    expect(errors).toMatchObject({
      title: "Enter a title of 2 to 160 characters",
      categoryId: "Choose a category",
      price: "Enter a price like 450 or 450.50",
    });
  });

  it("maps painting attribute issues", () => {
    let details: unknown;
    try {
      parseAttributes("painting", { medium: "", widthCm: -1, heightCm: 10, year: 2025 });
    } catch (error) {
      details = (error as AppError).details;
    }
    expect(fieldErrors(failure(details))).toMatchObject({
      medium: "Enter the medium, for example Oil on canvas",
      widthCm: "Enter the width in centimetres",
    });
  });

  it("returns nothing for other errors", () => {
    expect(fieldErrors({ ...failure([]), code: "CONFLICT" })).toEqual({});
  });
});
