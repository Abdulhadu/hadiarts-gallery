import { expect, test } from "@playwright/test";

test.skip(({ isMobile }) => !isMobile, "phone layout only");

test("the phone menu covers the screen, keeps the button on one line and closes after choosing a page", async ({
  page,
}) => {
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Menu" });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(page.getByRole("button", { name: "Close" })).toHaveAttribute("aria-expanded", "true");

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
  await page.getByRole("button", { name: "Menu" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("navigation", { name: "Mobile" })).toBeHidden();
});
