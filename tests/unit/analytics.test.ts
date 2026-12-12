import { afterEach, describe, expect, it, vi } from "vitest";

import { eventFromElement, safeProps, track } from "@/lib/analytics";

describe("safeProps", () => {
  it("keeps only the allowed, non-personal fields", () => {
    expect(safeProps({ source: "painting", category: "portraits", name: "Ana", message: "hello" })).toEqual({
      source: "painting",
      category: "portraits",
    });
  });

  it("drops anything that looks like an email or a phone number, and long text", () => {
    expect(safeProps({ source: "ana@example.com" })).toEqual({});
    expect(safeProps({ source: "+92 313 7707410" })).toEqual({});
    expect(safeProps({ category: "x".repeat(61) })).toEqual({});
  });

  it("keeps numbers and true/false values", () => {
    expect(safeProps({ step: 2, sharp: true })).toEqual({ step: 2, sharp: true });
  });
});

describe("track", () => {
  afterEach(() => {
    delete (globalThis as { window?: unknown }).window;
  });

  it("sends the event with cleaned fields to Umami and records it for tests", () => {
    const events: unknown[] = [];
    const umami = { track: vi.fn() };
    (globalThis as { window?: unknown }).window = { hadiartsEvents: events, umami };
    track("whatsapp_clicked", { source: "float", email: "a@b.c" });
    expect(umami.track).toHaveBeenCalledWith("whatsapp_clicked", { source: "float" });
    expect(events).toEqual([{ event: "whatsapp_clicked", props: { source: "float" } }]);
  });

  it("works quietly when Umami is not loaded or is blocked", () => {
    (globalThis as { window?: unknown }).window = {};
    expect(() => track("contact_sent")).not.toThrow();
    (globalThis as { window?: unknown }).window = {
      umami: {
        track: () => {
          throw new Error("blocked");
        },
      },
    };
    expect(() => track("contact_sent")).not.toThrow();
  });

  it("does nothing on the server", () => {
    expect(() => track("contact_sent")).not.toThrow();
  });
});

describe("eventFromElement", () => {
  it("reads a known event and its source from data attributes", () => {
    expect(eventFromElement({ event: "whatsapp_clicked", source: "footer" })).toEqual({
      event: "whatsapp_clicked",
      props: { source: "footer" },
    });
  });

  it("ignores unknown event names", () => {
    expect(eventFromElement({ event: "whatsapp_click" })).toBeNull();
    expect(eventFromElement({})).toBeNull();
  });
});
