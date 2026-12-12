import { describe, expect, it } from "vitest";
import {
  absolute,
  breadcrumbJsonLd,
  faqJsonLd,
  jsonLdScript,
  organizationJsonLd,
  paintingJsonLd,
  sharingImage,
  sitemapEntries,
  STATIC_PATHS,
} from "@/modules/seo/structured-data";

const base = "https://hadiarts.example";

const painting = {
  slug: "sunflower-girl",
  title: 'Girl with a "sunflower"',
  summary: "Oil portrait.",
  categoryName: "Portraits",
  categorySlug: "portraits",
  availability: "available" as const,
  priceCents: 45000,
  currency: "USD",
  attributes: { widthCm: 60, heightCm: 80, medium: "Oil on canvas" },
};

describe("absolute", () => {
  it("joins the site address and a path without double slashes", () => {
    expect(absolute(base, "/art/a")).toBe("https://hadiarts.example/art/a");
    expect(absolute(`${base}/`, "/")).toBe("https://hadiarts.example/");
  });
});

describe("paintingJsonLd", () => {
  it("describes the painting as a visual artwork with its size and medium", () => {
    const ld = paintingJsonLd(base, painting, "https://img/1.jpg");
    expect(ld["@type"]).toBe("VisualArtwork");
    expect(ld.name).toBe(painting.title);
    expect(ld.artMedium).toBe("Oil on canvas");
    expect(ld.width).toEqual({ "@type": "Distance", name: "60 cm" });
    expect(ld.height).toEqual({ "@type": "Distance", name: "80 cm" });
    expect(ld.url).toBe(`${base}/art/sunflower-girl`);
    expect(ld.image).toBe("https://img/1.jpg");
  });

  it("offers an available painting at its price", () => {
    const ld = paintingJsonLd(base, painting, null);
    expect(ld.offers).toEqual({
      "@type": "Offer",
      price: "450.00",
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      url: `${base}/art/sunflower-girl`,
    });
  });

  it("marks a sold painting as sold out and leaves out a missing price", () => {
    const sold = paintingJsonLd(base, { ...painting, availability: "sold" }, null);
    expect(sold.offers?.availability).toBe("https://schema.org/SoldOut");
    expect(paintingJsonLd(base, { ...painting, priceCents: null }, null).offers).toBeUndefined();
  });

  it("leaves out size when none is saved", () => {
    const ld = paintingJsonLd(base, { ...painting, attributes: {} }, null);
    expect(ld.width).toBeUndefined();
    expect(ld.artMedium).toBeUndefined();
  });
});

describe("faqJsonLd", () => {
  it("turns questions and answers into an FAQ page", () => {
    const ld = faqJsonLd([{ question: "Q?", answer: "A." }]);
    expect(ld["@type"]).toBe("FAQPage");
    expect(ld.mainEntity).toEqual([
      { "@type": "Question", name: "Q?", acceptedAnswer: { "@type": "Answer", text: "A." } },
    ]);
  });
});

describe("breadcrumbJsonLd", () => {
  it("numbers the trail from 1 with absolute addresses", () => {
    const ld = breadcrumbJsonLd(base, [
      { name: "Home", path: "/" },
      { name: "Portraits", path: "/portraits" },
    ]);
    expect(ld.itemListElement[1]).toEqual({
      "@type": "ListItem",
      position: 2,
      name: "Portraits",
      item: `${base}/portraits`,
    });
  });
});

describe("organizationJsonLd", () => {
  it("states only what the site already says: name, address, email and logo", () => {
    const ld = organizationJsonLd(base, "HadiArts Gallery", "hadi27767@gmail.com");
    expect(ld).toEqual({
      "@context": "https://schema.org",
      "@type": "Organization",
      name: "HadiArts Gallery",
      url: `${base}/`,
      email: "hadi27767@gmail.com",
      logo: `${base}/icon.png`,
    });
  });
});

describe("jsonLdScript", () => {
  it("escapes characters that could close the script tag", () => {
    const out = jsonLdScript({ name: "</script><b>x</b> & more" });
    expect(out).not.toContain("</script>");
    expect(out).not.toContain("<b>");
    expect(JSON.parse(out)).toEqual({ name: "</script><b>x</b> & more" });
  });
});

describe("sharingImage", () => {
  it("crops a Cloudinary photo to the 1200 by 630 sharing size", () => {
    expect(sharingImage("demo", "hadiarts/p1")).toBe(
      "https://res.cloudinary.com/demo/image/upload/c_fill,g_auto,w_1200,h_630,q_auto,f_jpg/hadiarts/p1",
    );
  });
});

describe("sitemapEntries", () => {
  it("lists the fixed pages, the categories and every painting given", () => {
    const now = new Date("2026-12-12T00:00:00Z");
    const entries = sitemapEntries(base, [{ slug: "a", updatedAt: new Date("2026-12-01T00:00:00Z") }], now);
    const urls = entries.map((e) => e.url);
    for (const path of STATIC_PATHS) expect(urls).toContain(absolute(base, path));
    expect(urls).toContain(`${base}/portraits`);
    expect(urls).toContain(`${base}/art/a`);
    expect(entries.find((e) => e.url === `${base}/art/a`)?.lastModified).toEqual(new Date("2026-12-01T00:00:00Z"));
    expect(urls).not.toContain(`${base}/admin`);
    expect(new Set(urls).size).toBe(urls.length);
  });
});
