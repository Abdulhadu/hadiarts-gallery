import { expect, test } from "@playwright/test";
import { mockTurnstile } from "./helpers/commission-mocks";

test("a visitor sends a message; mistakes keep what they typed", async ({ page }) => {
  await mockTurnstile(page);
  await page.goto("/contact");
  const form = page.getByRole("form", { name: "Contact Hadi" });
  const send = form.getByRole("button", { name: "Send message" });
  await expect(send).toBeEnabled();
  await form.getByLabel("Your name").fill("Sarah Mitchell");
  await form.getByLabel("Email").fill("sarah@example.com");
  await form.getByLabel(/Order number/).fill("12345");
  await form.getByLabel("Message").fill("Can you paint our two dogs on one canvas?");
  await send.click();
  await expect(form.getByRole("alert")).toHaveText("Order numbers look like HA-2026-0001");
  await expect(form.getByLabel("Message")).toHaveValue("Can you paint our two dogs on one canvas?");
  await form.getByLabel(/Order number/).fill("ha-2026-0007");
  await expect(send).toBeEnabled();
  await send.click();
  await expect(page.getByRole("status")).toContainText("Thank you, your message is with Hadi.");
  await expect(page.getByRole("status")).toContainText("sarah@example.com");
});

test("the WhatsApp button opens a chat with a greeting", async ({ page }) => {
  await page.goto("/contact");
  const chat = page.getByRole("link", { name: "Chat on WhatsApp" });
  await expect(chat).toHaveAttribute("href", /^https:\/\/wa\.me\/\d+\?text=/);
});

for (const width of [320, 390]) {
  test(`the contact page fits a ${width}px phone`, async ({ page }) => {
    await mockTurnstile(page);
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/contact");
    await page.getByLabel("Message", { exact: true }).fill("x".repeat(400));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBe(0);
    await page.getByRole("button", { name: "Send message" }).scrollIntoViewIfNeeded();
    await expect(page.getByRole("button", { name: "Send message" })).toBeInViewport();
  });
}
