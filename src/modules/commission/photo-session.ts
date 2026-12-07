import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

export const ORDER_FOLDER = "hadiarts/orders";
const LIFETIME_MS = 2 * 60 * 60 * 1000;

export type PhotoSession = { token: string; sessionId: string; folder: string };

function mac(body: string, secret: string): string {
  return createHmac("sha256", secret).update(`photo-session:${body}`).digest("base64url");
}

export function createPhotoSession(secret: string, now: Date): PhotoSession {
  const sessionId = randomUUID();
  const body = Buffer.from(JSON.stringify({ sid: sessionId, exp: now.getTime() + LIFETIME_MS })).toString("base64url");
  return { token: `${body}.${mac(body, secret)}`, sessionId, folder: `${ORDER_FOLDER}/${sessionId}` };
}

export function readPhotoSession(token: string, secret: string, now: Date): Omit<PhotoSession, "token"> | null {
  const [body, given, extra] = token.split(".");
  if (!body || !given || extra !== undefined) return null;
  const expected = Buffer.from(mac(body, secret));
  const actual = Buffer.from(given);
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  try {
    const { sid, exp } = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as {
      sid?: unknown;
      exp?: unknown;
    };
    if (typeof sid !== "string" || !/^[0-9a-f-]{36}$/.test(sid) || typeof exp !== "number" || exp < now.getTime()) {
      return null;
    }
    return { sessionId: sid, folder: `${ORDER_FOLDER}/${sid}` };
  } catch {
    return null;
  }
}
