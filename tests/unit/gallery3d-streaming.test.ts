import { describe, expect, it } from "vitest";
import { planTextures, sizedTextureUrl, textureProfile } from "@/modules/gallery3d/streaming";

const row = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, x: i, z: 0 }));

describe("texture budget", () => {
  it("loads at most the profile's number of paintings, nearest first", () => {
    const plan = planTextures(row(60), { x: 0, z: 0, yaw: 0 }, { loaded: 12, sharp: 2 });
    const loaded = [...plan.values()].filter((a) => a === "load" || a === "sharp");
    expect(loaded).toHaveLength(12);
    expect(plan.get("p0")).toBe("sharp");
    expect(plan.get("p1")).toBe("sharp");
    expect(plan.get("p2")).toBe("load");
    expect(plan.get("p11")).toBe("load");
    expect(plan.get("p12")).toBe("keep");
    expect(plan.get("p40")).toBe("drop");
  });

  it("never makes a far painting sharp or loads one beyond reach", () => {
    const plan = planTextures([{ id: "far", x: 50, z: 0 }], { x: 0, z: 0, yaw: 0 }, { loaded: 12, sharp: 2 });
    expect(plan.get("far")).toBe("drop");
  });

  it("gives phones a smaller budget and smaller textures than computers", () => {
    const phone = textureProfile({ coarse: true, width: 390 });
    const desk = textureProfile({ coarse: false, width: 1440 });
    expect(phone.loaded).toBeLessThan(desk.loaded);
    expect(phone.normalPx).toBe(512);
    expect(desk.sharpPx).toBe(2048);
  });

  it("asks Cloudinary for a texture no larger than the size needed on both sides", () => {
    expect(sizedTextureUrl("https://res.cloudinary.com/d/image/upload/c_limit,w_1024,q_auto,f_jpg/a/b", 512)).toBe(
      "https://res.cloudinary.com/d/image/upload/c_limit,w_512,h_512,q_auto,f_jpg/a/b",
    );
  });
});

describe("view aware loading", () => {
  const ahead = (d: number) => ({ id: `a${d}`, x: 0, z: -d });
  const behind = (d: number) => ({ id: `b${d}`, x: 0, z: d });

  it("loads paintings ahead of the viewer before paintings behind at the same distance", () => {
    const plan = planTextures([ahead(10), behind(10)], { x: 0, z: 0, yaw: 0 }, { loaded: 1, sharp: 0 });
    expect(plan.get("a10")).toBe("load");
    expect(plan.get("b10")).not.toBe("load");
  });

  it("loads a painting far down the hall once it is in view", () => {
    const plan = planTextures([ahead(30)], { x: 0, z: 0, yaw: 0 }, { loaded: 12, sharp: 2 });
    expect(plan.get("a30")).toBe("load");
  });

  it("turning around brings the paintings behind into view", () => {
    const plan = planTextures([ahead(20), behind(20)], { x: 0, z: 0, yaw: Math.PI }, { loaded: 1, sharp: 0 });
    expect(plan.get("b20")).toBe("load");
  });
});
