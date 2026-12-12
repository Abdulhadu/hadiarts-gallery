import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@vercel/analytics", () => ({ track: vi.fn() }));

import { track as vercelTrack } from "@vercel/analytics";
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
    vi.mocked(vercelTrack).mockClear();
    delete (globalThis as { window?: unknown }).window;
  });

  it("sends the event with cleaned fields and records it for tests", () => {
    const events: unknown[] = [];
    (globalThis as { window?: unknown }).window = { hadiartsEvents: events };
    track("whatsapp_clicked", { source: "float", email: "a@b.c" });
    expect(vercelTrack).toHaveBeenCalledWith("whatsapp_clicked", { source: "float" });
    expect(events).toEqual([{ event: "whatsapp_clicked", props: { source: "float" } }]);
  });

  it("does nothing on the server", () => {
    track("contact_sent");
    expect(vercelTrack).not.toHaveBeenCalled();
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
