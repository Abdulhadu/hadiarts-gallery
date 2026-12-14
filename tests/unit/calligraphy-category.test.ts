import { describe, expect, it } from "vitest";
import { CATEGORIES } from "@/modules/catalog/categories";
import { parsePaintingFilename } from "@/modules/catalog/painting-filename";
import { site } from "@/lib/site";
import { sitemapEntries } from "@/modules/seo/structured-data";

describe("calligraphy category", () => {
  it("is a gallery category with its own page name and intro", () => {
    expect(CATEGORIES.calligraphy.name).toBe("Calligraphy");
    expect(CATEGORIES.calligraphy.intro).toMatch(/Arabic calligraphy/);
  });

  it("appears in the main menu after Nature", () => {
    const labels = site.nav.map((n) => n.label);
    expect(labels.indexOf("Calligraphy")).toBe(labels.indexOf("Nature") + 1);
    expect(site.nav.find((n) => n.label === "Calligraphy")?.href).toBe("/calligraphy");
  });

  it("is read from a file name", () => {
    expect(parsePaintingFilename("vertical_calligraphy_60_x_90.jpg").category).toBe("calligraphy");
  });

  it("is listed in the sitemap", () => {
    const urls = sitemapEntries("https://example.com", [], new Date()).map((e) => e.url);
    expect(urls).toContain("https://example.com/calligraphy");
  });
});
