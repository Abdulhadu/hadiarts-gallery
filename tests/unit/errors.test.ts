import { describe, expect, it, vi } from "vitest";
import { AppError, toAppError, withErrorHandling } from "@/lib/errors";

vi.mock("@/lib/logger", () => ({
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() },
}));

describe("toAppError", () => {
  it("keeps an AppError as it is", () => {
    const err = new AppError("NOT_FOUND", "Missing");
    expect(toAppError(err)).toBe(err);
  });

  it("wraps unknown errors as INTERNAL without leaking the message", () => {
    const wrapped = toAppError(new Error("db password=secret"));
    expect(wrapped.code).toBe("INTERNAL");
    expect(wrapped.message).toBe("Something went wrong");
    expect(wrapped.status).toBe(500);
  });
});

describe("withErrorHandling", () => {
  it("returns ok with data on success", async () => {
    const result = await withErrorHandling("test.ok", async () => 42);
    expect(result).toEqual({ ok: true, data: 42 });
  });

  it("returns a typed failure on throw", async () => {
    const result = await withErrorHandling("test.fail", async () => {
      throw new AppError("VALIDATION", "Bad input");
    });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("VALIDATION");
      expect(result.error.requestId).toMatch(/^[0-9a-f-]{36}$/);
    }
  });
});
