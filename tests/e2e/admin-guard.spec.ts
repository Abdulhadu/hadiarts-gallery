import { expect, test } from "@playwright/test";

test("admin pages send a signed-out visitor to the sign-in page", async ({ page }) => {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/sign-in/);
  await expect(page.getByRole("heading", { name: "Studio sign-in" })).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByRole("button", { name: "Send sign-in link" })).toBeVisible();
});

test("nested admin pages are guarded too", async ({ page }) => {
  await page.goto("/admin/products");
  await expect(page).toHaveURL(/\/admin\/sign-in/);
});

test("the sign-in page is hidden from search engines", async ({ page }) => {
  await page.goto("/admin/sign-in");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});

test("a non-admin address gets the same answer and no link", async ({ page }) => {
  await page.goto("/admin/sign-in");
  await page.getByLabel("Email").fill("stranger@example.com");
  await page.getByRole("button", { name: "Send sign-in link" }).click();
  await expect(page).toHaveURL(/\/admin\/check-email/);
});

test("an invalid address shows an error on the form", async ({ page }) => {
  await page.goto("/admin/sign-in");
  await page.getByLabel("Email").fill("not-an-email");
  await page.getByLabel("Email").evaluate((el: HTMLInputElement) => (el.type = "text"));
  await page.getByRole("button", { name: "Send sign-in link" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "Enter a valid email address" })).toBeVisible();
});

test("the check-email page explains what to do next", async ({ page }) => {
  await page.goto("/admin/check-email");
  await expect(page.getByRole("heading", { name: "Check your email" })).toBeVisible();
});
