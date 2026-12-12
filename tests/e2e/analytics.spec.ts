import { expect, test, type Page } from "@playwright/test";

type Recorded = { event: string; props: Record<string, unknown> };

async function recorded(page: Page): Promise<Recorded[]> {
  return page.evaluate(() => (window as unknown as { hadiartsEvents: Recorded[] }).hadiartsEvents);
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    (window as unknown as { hadiartsEvents: unknown[] }).hadiartsEvents = [];
  });
  await page.route("https://wa.me/**", (route) => route.fulfill({ body: "ok" }));
});

test("a WhatsApp click is counted with where it came from", async ({ page, context }) => {
  await page.goto("/");
  const popup = context.waitForEvent("page");
  await page.getByRole("link", { name: "Message HadiArts Gallery on WhatsApp" }).click();
  await (await popup).close();
  expect(await recorded(page)).toContainEqual({ event: "whatsapp_clicked", props: { source: "floating" } });
});

test("choosing a country in the shipping calculator is counted", async ({ page }) => {
  await page.goto("/pricing");
  const country = page.getByLabel("Ship to");
  test.skip((await country.count()) === 0, "no shipping rates in this database");
  await country.selectOption({ index: 1 });
  const events = await recorded(page);
  expect(events.at(-1)?.event).toBe("shipping_estimated");
  expect(events.at(-1)?.props).toMatchObject({ source: "pricing" });
});

test("nothing is recorded or sent to Vercel outside a Vercel deployment", async ({ page }) => {
  const insights: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/_vercel/insights")) insights.push(r.url());
  });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(insights).toEqual([]);
});
