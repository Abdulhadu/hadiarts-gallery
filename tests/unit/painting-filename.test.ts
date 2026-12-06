import { describe, expect, it } from "vitest";
import { parsePaintingFilename } from "@/modules/catalog/painting-filename";

describe("parsePaintingFilename", () => {
  it("puts the larger number on the width for a horizontal painting", () => {
    expect(parsePaintingFilename("horizental_landscape_50_x_60_cm.jpg")).toEqual({
      category: "nature",
      orientation: "landscape",
      widthCm: 60,
      heightCm: 50,
    });
  });

  it("accepts the words in any order and the correct spelling too", () => {
    expect(parsePaintingFilename("landscape_horizontal_100_x_140_cm.jpeg")).toMatchObject({
      category: "nature",
      widthCm: 140,
      heightCm: 100,
    });
  });

  it("puts the larger number on the height for a vertical painting", () => {
    expect(parsePaintingFilename("abstract_vertical_100_x_120_cm.jpeg")).toEqual({
      category: "abstract",
      orientation: "portrait",
      widthCm: 100,
      heightCm: 120,
    });
  });

  it("reads 'portrait' after the orientation as the Portraits category", () => {
    expect(parsePaintingFilename("vertical_hourse_portrait_60_x_90.jpg")).toEqual({
      category: "portraits",
      orientation: "portrait",
      widthCm: 60,
      heightCm: 90,
    });
  });

  it("handles square paintings and copy suffixes", () => {
    expect(parsePaintingFilename("abstract_square_180_x_180_cm.jpg")).toMatchObject({ widthCm: 180, heightCm: 180 });
    expect(parsePaintingFilename("horizental_landscape_50_x_60_cm_3.jpeg")).toMatchObject({
      widthCm: 60,
      heightCm: 50,
    });
  });

  it("ignores an upload prefix of digits", () => {
    expect(parsePaintingFilename("1796585079224_abstract_square_180_x_180_cm.jpg")).toMatchObject({
      category: "abstract",
    });
  });

  it("returns nulls when the name has no category or size", () => {
    expect(parsePaintingFilename("WhatsApp_Image_2022-09-03_at_1.04.05_PM.jpeg")).toEqual({
      category: null,
      orientation: null,
      widthCm: null,
      heightCm: null,
    });
  });
});
