import { TURNSTILE_TEST_SECRETS } from "./turnstile";

type Source = Record<string, string | undefined>;

const REQUIRED = [
  "NEXT_PUBLIC_SITE_URL",
  "NEXT_PUBLIC_WHATSAPP_NUMBER",
  "DATABASE_URL",
  "DATABASE_URL_UNPOOLED",
  "CLOUDINARY_CLOUD_NAME",
  "CLOUDINARY_API_KEY",
  "CLOUDINARY_API_SECRET",
  "RESEND_API_KEY",
  "EMAIL_FROM",
  "ADMIN_EMAIL",
  "AUTH_SECRET",
  "AUTH_URL",
  "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
  "TURNSTILE_SECRET_KEY",
] as const;

const DATABASE_ADDRESS = /^postgres(ql)?:\/\/[^\s"']+$/;
const SITE_KEY = /^[0-3]x[\w-]{8,}$/;

const INVOICE_KEYS = ["INVOICE_PAYONEER_EMAIL", "INVOICE_US_ACCOUNT_NUMBER", "INVOICE_BANK_IBAN"] as const;

function present(env: Source, key: string): boolean {
  return Boolean(env[key]?.trim());
}

export function launchProblems(env: Source): string[] {
  const problems = REQUIRED.filter((key) => !present(env, key)).map((key) => `${key} is not set`);
  if (env.TURNSTILE_SECRET_KEY && Object.values(TURNSTILE_TEST_SECRETS).includes(env.TURNSTILE_SECRET_KEY as never))
    problems.push("TURNSTILE_SECRET_KEY is a Cloudflare test key");
  if (env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.startsWith("1x") || env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.startsWith("2x"))
    problems.push("NEXT_PUBLIC_TURNSTILE_SITE_KEY is a Cloudflare test key");
  if (env.RATE_LIMITS === "off") problems.push("RATE_LIMITS is off, so the forms have no flood protection");
  if (env.EMAIL_TRANSPORT === "log") problems.push("EMAIL_TRANSPORT is log, so no email would be sent");
  if (present(env, "AUTH_SECRET") && (env.AUTH_SECRET ?? "").length < 32)
    problems.push("AUTH_SECRET is shorter than 32 characters");
  if (present(env, "NEXT_PUBLIC_SITE_URL") && !env.NEXT_PUBLIC_SITE_URL?.startsWith("https://"))
    problems.push("NEXT_PUBLIC_SITE_URL must start with https://");
  for (const key of ["DATABASE_URL", "DATABASE_URL_UNPOOLED"])
    if (present(env, key) && !DATABASE_ADDRESS.test(env[key] ?? "")) problems.push(`${key} is not a valid address`);
  if (present(env, "NEXT_PUBLIC_TURNSTILE_SITE_KEY") && !SITE_KEY.test(env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ?? ""))
    problems.push("NEXT_PUBLIC_TURNSTILE_SITE_KEY does not look like a Cloudflare site key");
  if (
    present(env, "AUTH_URL") &&
    present(env, "NEXT_PUBLIC_SITE_URL") &&
    !sameOrigin(env.AUTH_URL, env.NEXT_PUBLIC_SITE_URL)
  )
    problems.push("AUTH_URL must be on the same address as NEXT_PUBLIC_SITE_URL");
  return problems;
}

function sameOrigin(a = "", b = ""): boolean {
  try {
    return new URL(a).origin === new URL(b).origin;
  } catch {
    return false;
  }
}

export function launchWarnings(env: Source): string[] {
  const warnings: string[] = [];
  if (!INVOICE_KEYS.some((key) => present(env, key)))
    warnings.push(
      "No INVOICE_PAYONEER_EMAIL, INVOICE_US_ACCOUNT_NUMBER or INVOICE_BANK_IBAN, so invoices show no way to pay",
    );
  if (env.EMAIL_FROM?.includes("@resend.dev"))
    warnings.push("EMAIL_FROM uses the Resend test sender, which only delivers to the account owner");
  return warnings;
}
