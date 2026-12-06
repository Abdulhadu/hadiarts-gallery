import { describe, expect, it } from "vitest";
import { orientationOf } from "@/modules/media/orientation";

describe("orientationOf", () => {
  it("calls exact and near-square images square", () => {
    expect(orientationOf(1000, 1000)).toBe("square");
    expect(orientationOf(1000, 1040)).toBe("square");
    expect(orientationOf(1045, 1000)).toBe("square");
  });

  it("calls taller images portrait", () => {
    expect(orientationOf(1000, 1500)).toBe("portrait");
    expect(orientationOf(1000, 1060)).toBe("portrait");
  });

  it("calls wider images landscape", () => {
    expect(orientationOf(1500, 1000)).toBe("landscape");
  });
});
