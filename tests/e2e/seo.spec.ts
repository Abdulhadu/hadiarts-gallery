import { randomUUID } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { sql } from "drizzle-orm";
import { createTestDb, type TestDb } from "../helpers/test-db";
import { e2eDatabaseUrl, signInAsAdmin } from "./helpers/admin-session";

test.describe.configure({ mode: "serial" });

const run = randomUUID().slice(0, 8);
const prefix = `qa-seo-${run}`;
const slug = `${prefix}-tricky`;
const title = `Rose "${run}" </script><b>x</b>`;
let t: TestDb;

async function jsonLd(page: Page): Promise<Record<string, unknown>[]> {
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  return blocks.flatMap((b) => JSON.parse(b) as Record<string, unknown> | Record<string, unknown>[]);
}

test.describe("with a database", () => {
  test.skip(!e2eDatabaseUrl, "needs DATABASE_URL");

  test.beforeAll(async () => {
    t = await createTestDb(e2eDatabaseUrl!);
    await t.insertProductRow({ slug, title, category: "portraits", status: "published" });
    await t.insertProductRow({ slug: `${prefix}-draft`, title: "SEO draft", category: "portraits", status: "draft" });
    await t.db.execute(sql`update products set price_cents = 45000, currency = 'USD' where slug = ${slug}`);
    await t.insertMedia(slug, [{ cloudinaryId: "t_/seo", sortOrder: 1, kind: "main", width: 900, height: 1200 }]);
  });

  test.afterAll(async () => {
    await t?.deleteProductsWhereSlugStarts(prefix);
    await t?.cleanup();
  });

  test("a painting page tells search engines and social sites what it is", async ({ page, baseURL }) => {
    await signInAsAdmin(page.context(), baseURL!);
    await page.goto(`/admin/paintings/${await t.productId(slug)}`);
    await page.getByRole("button", { name: "Save painting" }).click();
    await expect(page.getByRole("status")).toContainText("Saved");

    await page.goto(`/art/${slug}`);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/art/${slug}$`));
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
      "content",
      /c_fill,g_auto,w_1200,h_630.*\/t_\/seo$/,
    );
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      /Oil on canvas, hand-painted by Hadi/,
    );

    const blocks = await jsonLd(page);
    const art = blocks.find((b) => b["@type"] === "VisualArtwork")!;
    expect(art.name).toBe(title);
    expect(art.offers).toMatchObject({
      price: "450.00",
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
    });
    expect(art.width).toEqual({ "@type": "Distance", name: "40 cm" });
    expect(blocks.some((b) => b["@type"] === "BreadcrumbList")).toBe(true);
    expect(await page.locator("b", { hasText: "x" }).count()).toBe(0);
  });

  test("the sitemap lists published paintings and not drafts", async ({ request }) => {
    const xml = await (await request.get("/sitemap.xml")).text();
    expect(xml).toContain(`/art/${slug}</loc>`);
    expect(xml).not.toContain(`${prefix}-draft`);
    expect(xml).toContain("/virtual-gallery</loc>");
    expect(xml).not.toContain("/admin");
  });
});

test("robots.txt keeps the studio out of search and points to the sitemap", async ({ request }) => {
  const text = await (await request.get("/robots.txt")).text();
  expect(text).toMatch(/Disallow: \/admin/);
  expect(text).toMatch(/Disallow: \/api/);
  expect(text).toMatch(/Sitemap: .*\/sitemap\.xml/);
});

test("the home page describes the business and the FAQ is marked up as questions", async ({ page }) => {
  await page.goto("/");
  const org = (await jsonLd(page)).find((b) => b["@type"] === "Organization")!;
  expect(org).toMatchObject({ name: "HadiArts Gallery", email: "hadi27767@gmail.com" });
  await page.goto("/faq");
  const faq = (await jsonLd(page)).find((b) => b["@type"] === "FAQPage")!;
  expect((faq.mainEntity as unknown[]).length).toBeGreaterThanOrEqual(5);
});

const pages = [
  "/",
  "/gallery",
  "/portraits",
  "/virtual-gallery",
  "/commission",
  "/pricing",
  "/about",
  "/faq",
  "/contact",
  "/policies/shipping",
  "/policies/privacy",
];

test("every public page has its own title, description, canonical address and sharing image", async ({ page }) => {
  const titles = new Set<string>();
  for (const path of pages) {
    await page.goto(path);
    const pageTitle = await page.title();
    expect(pageTitle.length, path).toBeGreaterThan(5);
    titles.add(pageTitle);
    await expect(page.locator('meta[name="description"]'), path).toHaveAttribute("content", /.{40,}/);
    await expect(page.locator('link[rel="canonical"]'), path).toHaveAttribute(
      "href",
      new RegExp(`${path === "/" ? "/?" : path}$`),
    );
    await expect(page.locator('meta[property="og:image"]').first(), path).toHaveAttribute("content", /^https?:\/\//);
  }
  expect(titles.size).toBe(pages.length);
});

test("the studio asks search engines not to index it", async ({ page }) => {
  await page.goto("/admin/sign-in");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});
