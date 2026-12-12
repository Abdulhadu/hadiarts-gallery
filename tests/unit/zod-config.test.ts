import { describe, expect, it } from "vitest";
import { z } from "@/lib/zod";

describe("shared zod setup", () => {
  it("runs without eval, so the browser's security policy never has to block it", () => {
    expect(z.config().jitless).toBe(true);
  });

  it("still validates", () => {
    expect(z.email().safeParse("a@b.co").success).toBe(true);
  });
});
