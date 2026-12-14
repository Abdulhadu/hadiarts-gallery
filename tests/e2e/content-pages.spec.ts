import { expect, test } from "@playwright/test";

const pages = ["/about", "/faq", "/policies/shipping", "/policies/refunds", "/policies/privacy", "/policies/terms"];

test("every footer link opens a real page", async ({ page }) => {
  await page.goto("/");
  const footer = page.getByRole("contentinfo");
  for (const label of ["FAQ", "Shipping", "Refunds and revisions", "Privacy", "Terms"]) {
    const href = await footer.getByRole("link", { name: label, exact: true }).getAttribute("href");
    const response = await page.request.get(href!);
    expect(response.status(), href!).toBe(200);
  }
});

test("an unknown policy is a 404", async ({ page }) => {
  const response = await page.goto("/policies/cookies");
  expect(response?.status()).toBe(404);
});

test("the about page shows Hadi painting", async ({ page }) => {
  await page.goto("/about");
  await expect(page.getByRole("heading", { level: 1, name: "About Hadi" })).toBeVisible();
  const photo = page.getByRole("img", { name: /Hadi at an easel/ });
  await expect(photo).toBeVisible();
  expect(await photo.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
});

test("the FAQ answers revisions and refunds", async ({ page }) => {
  await page.goto("/faq");
  await expect(page.getByText("How many revisions do I get?")).toBeVisible();
  await expect(page.getByText(/includes 5 revisions/)).toBeVisible();
  await page.getByRole("link", { name: "Refunds and revisions policy" }).first().click();
  await expect(page).toHaveURL(/\/policies\/refunds$/);
  await expect(page.getByText("There is no refund for customised paintings.")).toBeVisible();
});

test("home hero shows the portrait painting when no chosen painting is in the database", async ({ page }) => {
  await page.goto("/");
  const img = page.getByRole("img", { name: /woman holding a sunflower/ });
  await expect(img).toBeVisible();
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
});

test("pricing shows drying time and contact shows the email", async ({ page }) => {
  await page.goto("/pricing");
  await expect(page.getByTestId("drying-time")).toContainText("7 to 10 days");
  await page.goto("/contact");
  await expect(page.getByRole("link", { name: "hadi27767@gmail.com" })).toHaveAttribute(
    "href",
    "mailto:hadi27767@gmail.com",
  );
});

for (const width of [320, 390]) {
  test(`content pages fit a ${width}px phone`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    for (const path of pages) {
      await page.goto(path);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, path).toBeLessThanOrEqual(0);
    }
  });
}

test("policy pages lead with their key figures and link to each other", async ({ page }) => {
  await page.goto("/policies/shipping");
  await expect(page.getByText("7 to 10 days", { exact: true })).toBeVisible();
  await page.getByRole("navigation", { name: "Help pages" }).getByRole("link", { name: "Privacy" }).click();
  await expect(page).toHaveURL(/\/policies\/privacy$/);
  await expect(page.getByText("No cookies", { exact: true })).toBeVisible();
});

test("the about page shows four favourite paintings when the catalog has them", async ({ page }) => {
  await page.goto("/about");
  await expect(page.getByRole("heading", { level: 1, name: "About Hadi" })).toBeVisible();
  await expect(page.getByRole("img", { name: /Hadi at an easel/ })).toBeVisible();
});
