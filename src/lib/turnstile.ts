const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";

export const TURNSTILE_TEST_SECRETS = {
  pass: "1x0000000000000000000000000000000AA",
  fail: "2x0000000000000000000000000000000AA",
} as const;

type Fetcher = (url: string, init: { method: string; body: URLSearchParams }) => Promise<Response>;

export async function verifyTurnstile(token: string, secret: string, fetcher: Fetcher = fetch): Promise<boolean> {
  if (secret === TURNSTILE_TEST_SECRETS.pass) return true;
  if (secret === TURNSTILE_TEST_SECRETS.fail || !token) return false;
  try {
    const response = await fetcher(VERIFY_URL, {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
    });
    const body = (await response.json()) as { success?: unknown };
    return body.success === true;
  } catch {
    return false;
  }
}
