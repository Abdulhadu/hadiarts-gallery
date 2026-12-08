import type { Page } from "@playwright/test";
import { createHash } from "node:crypto";

export const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAAFklEQVR4nGP4z8DAwMDAxMDAwMDAAAANBAEB6kz4RwAAAABJRU5ErkJggg==",
  "base64",
);

const TURNSTILE = `window.turnstile = {
  render: function (el, opts) { setTimeout(function () { opts.callback("XXXX.DUMMY.TOKEN.XXXX"); }, 50); return "w1"; },
  remove: function () {}
};`;

function sign(publicId: string, version: number, secret: string): string {
  return createHash("sha1").update(`public_id=${publicId}&version=${version}${secret}`).digest("hex");
}

export async function mockTurnstile(page: Page): Promise<void> {
  await page.route(/challenges\.cloudflare\.com\/turnstile\/v0\/api\.js/, (route) =>
    route.fulfill({ contentType: "text/javascript", body: TURNSTILE }),
  );
}

export async function mockCommissionServices(page: Page): Promise<{ uploads: string[] }> {
  const secret = process.env.CLOUDINARY_API_SECRET;
  if (!secret) throw new Error("CLOUDINARY_API_SECRET is needed for commission e2e tests");
  const uploads: string[] = [];
  await mockTurnstile(page);
  await page.route(/api\.cloudinary\.com\/v1_1\/[^/]+\/image\/upload/, async (route) => {
    const body = route.request().postDataBuffer()?.toString("latin1") ?? "";
    const folder = body.match(/name="folder"\r\n\r\n([^\r]+)/)?.[1] ?? "";
    const type = body.match(/name="type"\r\n\r\n([^\r]+)/)?.[1];
    const publicId = `${folder}/${uploads.length + 1}-${Date.now()}`;
    uploads.push(`${type}:${publicId}`);
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        public_id: publicId,
        version: 1700000001,
        signature: sign(publicId, 1700000001, secret),
        width: 1200,
        height: 1500,
        type,
      }),
    });
  });
  return { uploads };
}
