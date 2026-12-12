import { STATIC_PATHS } from "@/modules/seo/structured-data";

export const SMOKE_PATHS = [...STATIC_PATHS, "/sitemap.xml", "/robots.txt", "/api/auth/session"];

const REQUIRED_HEADERS = ["content-security-policy", "strict-transport-security", "x-content-type-options"];

export function pageProblems(path: string, response: Response): string[] {
  if (response.status !== 200) return [`${path} returned ${response.status}`];
  const problems = REQUIRED_HEADERS.filter((name) => !response.headers.has(name)).map(
    (name) => `${path} is missing ${name}`,
  );
  if (response.headers.has("x-powered-by")) problems.push(`${path} sends x-powered-by`);
  if (response.headers.get("x-robots-tag")?.includes("noindex"))
    problems.push(`${path} tells search engines not to index it`);
  return problems;
}

export function redirectProblems(path: string, response: Response): string[] {
  const location = response.headers.get("location") ?? "";
  const redirected = response.status >= 300 && response.status < 400 && location.includes("/admin/sign-in");
  return redirected ? [] : [`${path} did not redirect to sign in (status ${response.status})`];
}
