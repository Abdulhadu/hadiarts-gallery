export type Mode = "development" | "production" | "test";
export type PolicyOptions = { analytics?: boolean };
export type HeaderOptions = PolicyOptions & { noindex?: boolean };

const UMAMI = "https://cloud.umami.is";
const UMAMI_API = "https://api-gateway.umami.dev";

export function contentSecurityPolicy(mode: Mode, options: PolicyOptions = {}): string {
  const devEval = mode === "development" ? " 'unsafe-eval'" : "";
  const statsScript = options.analytics ? ` ${UMAMI}` : "";
  const statsConnect = options.analytics ? ` ${UMAMI} ${UMAMI_API}` : "";
  return [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${devEval} https://challenges.cloudflare.com${statsScript}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://res.cloudinary.com",
    "font-src 'self'",
    `connect-src 'self' https://api.cloudinary.com${statsConnect}`,
    "frame-src https://challenges.cloudflare.com",
    "frame-ancestors 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}

export function securityHeaders(mode: Mode, options: HeaderOptions = {}): { key: string; value: string }[] {
  const headers = [
    { key: "Content-Security-Policy", value: contentSecurityPolicy(mode, options) },
    { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
    { key: "X-Content-Type-Options", value: "nosniff" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
    { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
    { key: "X-Frame-Options", value: "DENY" },
  ];
  if (options.noindex) headers.push({ key: "X-Robots-Tag", value: "noindex, nofollow" });
  return headers;
}
