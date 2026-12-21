import { describe, expect, it } from "vitest";
import { decodeCursor, encodeCursor } from "@/lib/cursor";

const id = "3f2a9c1e-5b7d-4e8a-9c21-7d4e5f6a8b90";

describe("cursor", () => {
  it("round-trips a position", () => {
    expect(decodeCursor(encodeCursor({ sortOrder: 3, id }))).toEqual({ sortOrder: 3, id });
  });

  it("produces a URL-safe string", () => {
    expect(encodeCursor({ sortOrder: -12, id })).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("rejects garbage with a VALIDATION error", () => {
    expect(() => decodeCursor("%%%")).toThrowError(expect.objectContaining({ code: "VALIDATION" }));
  });

  it("rejects well-formed base64 with the wrong shape", () => {
    const wrong = Buffer.from(JSON.stringify({ x: 1 })).toString("base64url");
    expect(() => decodeCursor(wrong)).toThrowError(expect.objectContaining({ code: "VALIDATION" }));
  });

  it("rejects an id that is not a UUID", () => {
    const wrong = Buffer.from(JSON.stringify({ s: 1, i: "1; drop table" })).toString("base64url");
    expect(() => decodeCursor(wrong)).toThrowError(expect.objectContaining({ code: "VALIDATION" }));
  });
});

describe("cursor bounds", () => {
  it("rejects a sort order outside the database integer range", () => {
    const wrong = Buffer.from(JSON.stringify({ s: 3_000_000_000, i: id })).toString("base64url");
    expect(() => decodeCursor(wrong)).toThrowError(expect.objectContaining({ code: "VALIDATION" }));
  });
});

describe("isCursor", () => {
  it("accepts a cursor this site made", async () => {
    const { isCursor } = await import("@/lib/cursor");
    expect(isCursor(encodeCursor({ sortOrder: 4, id }))).toBe(true);
  });

  it("rejects anything else", async () => {
    const { isCursor } = await import("@/lib/cursor");
    expect(isCursor("%%%")).toBe(false);
    expect(isCursor("bm9wZQ")).toBe(false);
  });
});
