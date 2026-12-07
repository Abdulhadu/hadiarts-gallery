import { describe, expect, it, vi } from "vitest";
import { AppError, toAppError, withErrorHandling } from "@/lib/errors";
import { logger } from "@/lib/logger";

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

describe("failure logs", () => {
  it("log the database's own reason and never the query parameters", async () => {
    const cause = Object.assign(new Error('invalid input value for enum media_kind: "reference"'), { code: "22P02" });
    const failed = Object.assign(
      new Error("Failed query: select * from orders where email = $1\nparams: buyer@example.com"),
      { name: "DrizzleQueryError", cause },
    );
    await withErrorHandling("test.db", async () => {
      throw failed;
    });
    const entry = vi.mocked(logger.error).mock.calls.at(-1)![0] as { err: Record<string, unknown> };
    expect(entry.err).toEqual({
      name: "DrizzleQueryError",
      message: "Failed query: select * from orders where email = $1",
      cause: { code: "22P02", message: 'invalid input value for enum media_kind: "reference"' },
    });
    expect(JSON.stringify(entry)).not.toContain("buyer@example.com");
  });

  it("log plain errors with name and message only", async () => {
    await withErrorHandling("test.plain", async () => {
      throw new TypeError("boom");
    });
    const entry = vi.mocked(logger.error).mock.calls.at(-1)![0] as { err: unknown };
    expect(entry.err).toEqual({ name: "TypeError", message: "boom" });
  });
});
