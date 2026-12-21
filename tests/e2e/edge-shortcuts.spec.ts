import { expect, test } from "@playwright/test";

test("scanner probes get a plain 404 before any page renders", async ({ request }) => {
  for (const path of [
    "/.env",
    "/.git/config",
    "/xmlrpc.php",
    "/blog/wp-includes/wlwmanifest.xml",
    "/api/config.json",
  ]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(404);
    expect(await response.text(), path).toBe("Not found");
  }
});

test("old shop addresses move to the gallery for good", async ({ request }) => {
  for (const path of ["/product/wood-print-wall-art", "/tag/painting-online"]) {
    const response = await request.get(path, { maxRedirects: 0 });
    expect(response.status(), path).toBe(301);
    expect(response.headers().location, path).toMatch(/\/gallery$/);
  }
});

test("the admin area still asks for sign-in", async ({ request }) => {
  const response = await request.get("/admin", { maxRedirects: 0 });
  expect([302, 307]).toContain(response.status());
  expect(response.headers().location).toMatch(/\/admin\/sign-in/);
});
