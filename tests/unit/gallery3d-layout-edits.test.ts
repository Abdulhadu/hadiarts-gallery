import { describe, expect, it } from "vitest";
import { move, toggleFeatured } from "@/modules/gallery3d/layout-edits";

describe("move", () => {
  it("moves an item up or down by one", () => {
    expect(move(["a", "b", "c"], 2, -1)).toEqual(["a", "c", "b"]);
    expect(move(["a", "b", "c"], 0, 1)).toEqual(["b", "a", "c"]);
  });

  it("does nothing at the ends", () => {
    expect(move(["a", "b"], 0, -1)).toEqual(["a", "b"]);
    expect(move(["a", "b"], 1, 1)).toEqual(["a", "b"]);
  });
});

describe("toggleFeatured", () => {
  it("adds to the end and removes when toggled again", () => {
    expect(toggleFeatured(["a"], "b", 8)).toEqual(["a", "b"]);
    expect(toggleFeatured(["a", "b"], "a", 8)).toEqual(["b"]);
  });

  it("does not add past the limit", () => {
    expect(toggleFeatured(["a", "b"], "c", 2)).toEqual(["a", "b"]);
  });
});
