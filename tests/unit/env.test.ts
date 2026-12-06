import { describe, expect, it } from "vitest";
import { parseServerEnv } from "@/lib/env-schema";

const base = {
  NODE_ENV: "test",
  NEXT_PUBLIC_SITE_URL: "http://localhost:3000",
  NEXT_PUBLIC_WHATSAPP_NUMBER: "923137707410",
};

describe("parseServerEnv", () => {
  it("accepts a minimal environment and leaves services optional", () => {
    const env = parseServerEnv(base);
    expect(env.NEXT_PUBLIC_SITE_URL).toBe("http://localhost:3000");
    expect(env.DATABASE_URL).toBeUndefined();
  });

  it("rejects a malformed database url", () => {
    expect(() => parseServerEnv({ ...base, DATABASE_URL: "not-a-url" })).toThrow();
  });

  it("rejects a WhatsApp number with symbols", () => {
    expect(() => parseServerEnv({ ...base, NEXT_PUBLIC_WHATSAPP_NUMBER: "+92 313" })).toThrow();
  });
});
