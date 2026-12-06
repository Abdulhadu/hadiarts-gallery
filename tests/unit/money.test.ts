import { describe, expect, it } from "vitest";
import { formatMoney } from "@/lib/money";

describe("formatMoney", () => {
  it("shows whole dollars without cents", () => {
    expect(formatMoney(120000, "USD")).toBe("$1,200");
  });

  it("shows cents when there are any", () => {
    expect(formatMoney(45050, "USD")).toBe("$450.50");
  });
});
