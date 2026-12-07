import { expect, test } from "@playwright/test";

test.skip(({ isMobile }) => !isMobile, "phone layout only");

test("the phone menu covers the screen, keeps the button on one line and closes after choosing a page", async ({
  page,
}) => {
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Menu", exact: true });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");

  const panel = page.getByRole("navigation", { name: "Mobile" });
  const viewport = page.viewportSize()!;
  const box = (await panel.boundingBox())!;
  expect(box.width).toBeGreaterThanOrEqual(viewport.width - 1);

  const cta = panel.getByRole("link", { name: "Commission a painting" });
  expect((await cta.boundingBox())!.height).toBeLessThanOrEqual(56);

  await panel.getByRole("link", { name: "Portraits" }).click();
  await expect(page).toHaveURL(/\/portraits$/);
  await expect(panel).toBeHidden();
});

test("Escape closes the phone menu", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("navigation", { name: "Mobile" })).toBeHidden();
});

test("the open menu has its own close button that stays on screen", async ({ page }) => {
  await page.goto("/gallery");
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Site menu" });
  const close = dialog.getByRole("button", { name: "Close menu" });
  await expect(close).toBeInViewport();
  await page.mouse.wheel(0, 600);
  await expect(close).toBeInViewport();
  await close.click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: "Menu", exact: true })).toBeInViewport();
});

for (const width of [320, 360, 700]) {
  test(`the header fits a ${width}px screen without wrapping`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const header = page.locator("header").first();
    expect((await header.boundingBox())!.height).toBeLessThanOrEqual(81);
    await expect(page.getByRole("button", { name: "Menu", exact: true })).toBeInViewport();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBe(0);
    const cta = page.locator("header").getByRole("link", { name: "Commission a painting" });
    if (await cta.isVisible()) expect((await cta.boundingBox())!.height).toBeLessThanOrEqual(48);
  });
}
