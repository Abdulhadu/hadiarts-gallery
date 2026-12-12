export function isPublicDeploy(context: string | undefined = process.env.CONTEXT): boolean {
  return !context || context === "production";
}

export function analyticsSiteId(): string | undefined {
  return process.env.NEXT_PUBLIC_UMAMI_WEBSITE_ID?.trim() || undefined;
}
