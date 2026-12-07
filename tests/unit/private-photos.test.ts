import { describe, expect, it, vi } from "vitest";
import { createPrivateUploadSignature, signParams, signedPrivateImageUrl } from "@/lib/cloudinary";
import { TURNSTILE_TEST_SECRETS, verifyTurnstile } from "@/lib/turnstile";
import { createPhotoSession, readPhotoSession, ORDER_FOLDER } from "@/modules/commission/photo-session";

const config = { cloudName: "demo", apiKey: "123", apiSecret: "abcd" };
const now = new Date("2026-12-08T10:00:00Z");

describe("private buyer photos on Cloudinary", () => {
  it("signs delivery links exactly as Cloudinary's own library does", () => {
    expect(signedPrivateImageUrl(config, "hadiarts/orders/s1/photo", 1600)).toBe(
      "https://res.cloudinary.com/demo/image/authenticated/s--VJmI-VTg--/c_limit,f_jpg,q_auto,w_1600/v1/hadiarts/orders/s1/photo",
    );
    expect(signedPrivateImageUrl(config, "hadiarts/orders/s1/photo", 400)).toContain("/s--X_3Zmltn--/");
  });

  it("signs uploads as private, into the session's folder, images only", () => {
    const signature = createPrivateUploadSignature(config, "hadiarts/orders/abc", now);
    expect(signature).toMatchObject({
      folder: "hadiarts/orders/abc",
      type: "authenticated",
      allowedFormats: "jpg,jpeg,png,webp,heic",
    });
    expect(signature.signature).toBe(
      signParams(
        {
          timestamp: signature.timestamp,
          folder: "hadiarts/orders/abc",
          allowed_formats: "jpg,jpeg,png,webp,heic",
          type: "authenticated",
        },
        "abcd",
      ),
    );
  });
});

describe("Turnstile", () => {
  it("accepts Cloudflare's always-pass test secret and refuses its always-fail one without a network call", async () => {
    const fetcher = vi.fn();
    expect(await verifyTurnstile("any", TURNSTILE_TEST_SECRETS.pass, fetcher)).toBe(true);
    expect(await verifyTurnstile("any", TURNSTILE_TEST_SECRETS.fail, fetcher)).toBe(false);
    expect(fetcher).not.toHaveBeenCalled();
  });

  it("asks Cloudflare for a real secret and trusts only success: true", async () => {
    const fetcher = vi.fn(async () => new Response(JSON.stringify({ success: true })));
    expect(await verifyTurnstile("tok", "real-secret", fetcher)).toBe(true);
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, { body: URLSearchParams }];
    expect(url).toBe("https://challenges.cloudflare.com/turnstile/v0/siteverify");
    expect(init.body.get("response")).toBe("tok");
    const failing = vi.fn(async () => new Response(JSON.stringify({ success: false })));
    expect(await verifyTurnstile("tok", "real-secret", failing)).toBe(false);
  });

  it("refuses an empty token and survives Cloudflare being down", async () => {
    expect(await verifyTurnstile("", "real-secret", vi.fn())).toBe(false);
    expect(
      await verifyTurnstile(
        "tok",
        "real-secret",
        vi.fn(async () => Promise.reject(new Error("down"))),
      ),
    ).toBe(false);
  });
});

describe("photo session", () => {
  const secret = "session-secret";

  it("gives each buyer a private folder that is read back from the token", () => {
    const session = createPhotoSession(secret, now);
    expect(session.folder).toBe(`${ORDER_FOLDER}/${session.sessionId}`);
    expect(readPhotoSession(session.token, secret, now)).toEqual({
      sessionId: session.sessionId,
      folder: session.folder,
    });
  });

  it("refuses a tampered, foreign or expired token", () => {
    const session = createPhotoSession(secret, now);
    const [body, mac] = session.token.split(".");
    const forged = Buffer.from(JSON.stringify({ sid: "someone-else", exp: Date.now() + 1e9 })).toString("base64url");
    expect(readPhotoSession(`${forged}.${mac}`, secret, now)).toBeNull();
    expect(readPhotoSession(`${body}.${mac}x`, secret, now)).toBeNull();
    expect(readPhotoSession(session.token, "other-secret", now)).toBeNull();
    expect(readPhotoSession(session.token, secret, new Date(now.getTime() + 3 * 3600_000))).toBeNull();
    expect(readPhotoSession("garbage", secret, now)).toBeNull();
  });
});
