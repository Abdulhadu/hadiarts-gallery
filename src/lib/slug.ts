import { AppError } from "@/lib/errors";

const MAX_LENGTH = 120;

export function slugify(input: string): string {
  const slug = input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, MAX_LENGTH)
    .replace(/-+$/, "");
  if (!slug) throw new AppError("VALIDATION", "Title needs at least one letter or number");
  return slug;
}
