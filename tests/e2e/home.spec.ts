import { expect, test } from "@playwright/test";

test("home page shows the hero, both calls to action and the WhatsApp button", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Hand-painted oil portraits");
  await expect(page.locator("#main").getByRole("link", { name: "Commission a painting" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Walk the gallery" })).toBeVisible();
  const whatsapp = page.getByRole("link", { name: "Message HadiArts Gallery on WhatsApp" });
  await expect(whatsapp).toHaveAttribute("href", /^https:\/\/wa\.me\/\d+\?text=/);
});

test("home page has no horizontal scroll", async ({ page }) => {
  await page.goto("/");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("unknown routes show the not-found page", async ({ page }) => {
  const response = await page.goto("/no-such-painting");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "This wall is empty" })).toBeVisible();
});
