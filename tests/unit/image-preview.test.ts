import { describe, expect, it } from "vitest";
import { previewStyle, previewUrl } from "@/lib/cloudinary";
import { responsiveImage } from "@/modules/catalog/display";
import { toHomeWorks } from "@/modules/catalog/home-works";
import { makeCard } from "../fakes/fake-catalog-repository";

describe("image previews", () => {
  it("builds a tiny blurred Cloudinary preview", () => {
    expect(previewUrl("demo", "hadiarts/paintings/a")).toBe(
      "https://res.cloudinary.com/demo/image/upload/c_limit,w_32,q_30,e_blur:300,f_auto/hadiarts/paintings/a",
    );
  });

  it("paints the preview behind the image with a warm tone", () => {
    expect(previewStyle("https://x.test/p.jpg")).toEqual({
      backgroundColor: "#d9cfc0",
      backgroundImage: 'url("https://x.test/p.jpg")',
      backgroundPosition: "center",
      backgroundSize: "cover",
    });
  });

  it("gives gallery and home images their preview", () => {
    const media = { cloudinaryId: "hadiarts/paintings/a", width: 800, height: 1000, alt: "A" };
    expect(responsiveImage("demo", media).style.backgroundImage).toContain("e_blur");
    const [work] = toHomeWorks([makeCard(1, { media })], "demo");
    expect(work!.image.style.backgroundImage).toContain("hadiarts/paintings/a");
  });
});
