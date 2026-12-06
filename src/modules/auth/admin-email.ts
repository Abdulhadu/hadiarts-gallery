function normalise(value: string | null | undefined): string {
  return (value ?? "").trim().toLowerCase();
}

export function isAdminEmail(email: string | null | undefined, allowed: string | undefined): boolean {
  const candidate = normalise(email);
  const admin = normalise(allowed);
  return candidate.length > 0 && admin.length > 0 && candidate === admin;
}
