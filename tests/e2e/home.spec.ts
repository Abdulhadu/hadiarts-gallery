import { expect, test } from "@playwright/test";

test("home page shows the hero, both calls to action and the WhatsApp button", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Hand-painted oil portraits");
  await expect(page.locator("#main").getByRole("link", { name: "Commission a painting" }).first()).toBeVisible();
  await expect(page.getByRole("link", { name: "Walk the gallery" })).toBeVisible();
  const whatsapp = page.getByRole("link", { name: "Message HadiArts Gallery on WhatsApp" });
  await expect(whatsapp).toHaveAttribute("href", /^https:\/\/wa\.me\/\d+\?text=/);
});

test("hero frame shows a real painting with a caption that links to it", async ({ page }) => {
  await page.goto("/");
  const hero = page.locator("section[aria-labelledby='hero-title'] figure");
  await expect(hero.getByRole("img").first()).toBeVisible();
  await expect(hero.getByRole("link")).toHaveAttribute("href", /^\/(art\/|portraits)/);
});

test("what I paint links to every category", async ({ page }) => {
  await page.goto("/");
  const section = page.locator("section[aria-labelledby='categories-title']");
  for (const name of ["Portraits", "Abstract", "Nature", "Calligraphy"]) {
    await expect(section.getByRole("link", { name: new RegExp(`^${name}`) })).toBeVisible();
  }
});

test("home FAQ opens an answer when its question is clicked", async ({ page }) => {
  await page.goto("/");
  const faq = page.locator("section[aria-labelledby='faq-title']");
  await expect(faq.getByText("Each custom painting includes 5 revisions")).toBeHidden();
  await faq.getByText("How many revisions do I get?").click();
  await expect(faq.getByText("Each custom painting includes 5 revisions")).toBeVisible();
  await expect(faq.getByRole("link", { name: "All questions on one page" })).toHaveAttribute("href", "/faq");
});

test("reviews show the Fiverr average and only well rated reviews", async ({ page }) => {
  await page.goto("/");
  const reviews = page.locator("section[aria-labelledby='reviews-title']");
  await expect(reviews.getByRole("link", { name: /Average of 53 reviews on Fiverr/ })).toBeVisible();
  await expect(reviews.getByText("alliedmidlands").first()).toBeVisible();
  await expect(reviews.getByText("fair. he did adjustments.")).toHaveCount(0);
  await expect(reviews.getByText("1 / 48")).toBeVisible();
  await reviews.getByRole("button", { name: "More reviews" }).click();
  await expect(reviews.getByText("1 / 48")).toBeHidden();
});

test("home page has no horizontal scroll", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(0);
});

test("unknown routes show the not-found page", async ({ page }) => {
  const response = await page.goto("/no-such-painting");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "This wall is empty" })).toBeVisible();
});
