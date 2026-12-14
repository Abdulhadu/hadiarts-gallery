import type { Availability } from "./catalog-types";
import type { ServerUpload } from "@/lib/cloudinary";
import type { Result } from "@/lib/errors";
import { parsePaintingFilename, type ParsedPaintingName } from "./painting-filename";

type Category = NonNullable<ParsedPaintingName["category"]>;

export type ImportEntry = {
  file: string;
  slug: string;
  title: string;
  summary: string;
  story: string;
  medium: string;
  alt: string;
  status: "published" | "draft";
  isFeatured: boolean;
  sortOrder: number;
  category?: Category;
  widthCm?: number;
  heightCm?: number;
  availability?: Availability;
  extraPhotos?: { file: string; alt: string }[];
};

export type ImportDeps = {
  categoryIdFor(slug: Category): Promise<string | null>;
  findExisting(slug: string): Promise<{ id: string; photoCount: number } | null>;
  createProduct(input: unknown): Promise<Result<{ id: string; slug: string }>>;
  updateProduct(id: string, input: unknown): Promise<Result<{ id: string; slug: string }>>;
  readImage(file: string): Promise<Uint8Array>;
  upload(bytes: Uint8Array, filename: string, publicId: string): Promise<ServerUpload>;
  attach(productId: string, upload: ServerUpload & { alt: string }): Promise<Result<unknown>>;
};

export type ImportRow = {
  file: string;
  slug: string;
  title: string;
  category: string;
  size: string;
  outcome: string;
  photo: string;
  status: string;
  note?: string;
};

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

async function addPhoto(entry: ImportEntry, id: string, deps: ImportDeps): Promise<string> {
  const photos = [{ file: entry.file, alt: entry.alt }, ...(entry.extraPhotos ?? [])];
  for (const [index, photo] of photos.entries()) {
    try {
      const bytes = await deps.readImage(photo.file);
      const publicId = index === 0 ? entry.slug : `${entry.slug}-${index + 1}`;
      const uploaded = await deps.upload(bytes, photo.file, publicId);
      const attached = await deps.attach(id, { ...uploaded, alt: photo.alt });
      if (!attached.ok) return `failed: ${attached.error.message}`;
    } catch (error) {
      return `failed: ${message(error)}`;
    }
  }
  return photos.length === 1 ? "added" : `added ${photos.length}`;
}

async function importOne(entry: ImportEntry, deps: ImportDeps): Promise<ImportRow> {
  const parsed = parsePaintingFilename(entry.file);
  const category = entry.category ?? parsed.category;
  const widthCm = entry.widthCm ?? parsed.widthCm;
  const heightCm = entry.heightCm ?? parsed.heightCm;
  const base = { file: entry.file, slug: entry.slug, title: entry.title };
  if (!category || !widthCm || !heightCm) {
    return {
      ...base,
      category: category ?? "?",
      size: "?",
      outcome: "skipped",
      photo: "-",
      status: "-",
      note: "File name has no category or size. Add them to the file name or to the manifest entry.",
    };
  }
  const size = `${widthCm} × ${heightCm} cm`;
  const categoryId = await deps.categoryIdFor(category);
  if (!categoryId) {
    return { ...base, category, size, outcome: `failed: no category ${category}`, photo: "-", status: "-" };
  }
  const input = (status: ImportEntry["status"]) => ({
    typeKey: "painting",
    categoryId,
    title: entry.title,
    slug: entry.slug,
    summary: entry.summary,
    story: entry.story,
    status,
    availability: entry.availability ?? "available",
    isFeatured: entry.isFeatured,
    sortOrder: entry.sortOrder,
    attributes: { medium: entry.medium, widthCm, heightCm, frame: "none" },
  });

  const existing = await deps.findExisting(entry.slug);
  let id = existing?.id;
  if (!id) {
    const created = await deps.createProduct(input("draft"));
    if (!created.ok)
      return { ...base, category, size, outcome: `failed: ${created.error.message}`, photo: "-", status: "-" };
    id = created.data.id;
  }
  const outcome = existing ? "already there" : "created";
  if (existing && existing.photoCount > 0) {
    return { ...base, category, size, outcome, photo: "already has photos", status: "unchanged" };
  }

  const photo = await addPhoto(entry, id, deps);
  if (!photo.startsWith("added") || entry.status === "draft")
    return { ...base, category, size, outcome, photo, status: "draft" };
  const published = await deps.updateProduct(id, input("published"));
  return {
    ...base,
    category,
    size,
    outcome,
    photo,
    status: published.ok ? "published" : `draft (publish failed: ${published.error.message})`,
  };
}

export async function runImport(entries: readonly ImportEntry[], deps: ImportDeps): Promise<ImportRow[]> {
  const rows: ImportRow[] = [];
  for (const entry of entries) rows.push(await importOne(entry, deps));
  return rows;
}

export type RetireDeps = Pick<ImportDeps, "findExisting"> & { archive(id: string): Promise<void> };
export type RetireRow = { slug: string; outcome: string };

export async function retireListings(slugs: string[], deps: RetireDeps): Promise<RetireRow[]> {
  const rows: RetireRow[] = [];
  for (const slug of slugs) {
    const existing = await deps.findExisting(slug);
    if (!existing) {
      rows.push({ slug, outcome: "not found" });
      continue;
    }
    try {
      await deps.archive(existing.id);
      rows.push({ slug, outcome: "archived" });
    } catch (error) {
      rows.push({ slug, outcome: `failed: ${message(error)}` });
    }
  }
  return rows;
}

export type PublishDeps = Pick<ImportDeps, "findExisting"> & { publish(id: string): Promise<void> };

export async function publishListings(slugs: string[], deps: PublishDeps): Promise<RetireRow[]> {
  const rows: RetireRow[] = [];
  for (const slug of slugs) {
    const existing = await deps.findExisting(slug);
    if (!existing) rows.push({ slug, outcome: "not found" });
    else if (existing.photoCount === 0) rows.push({ slug, outcome: "skipped: no photo" });
    else {
      try {
        await deps.publish(existing.id);
        rows.push({ slug, outcome: "published" });
      } catch (error) {
        rows.push({ slug, outcome: `failed: ${message(error)}` });
      }
    }
  }
  return rows;
}
