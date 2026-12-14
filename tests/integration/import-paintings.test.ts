import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { signParams } from "@/lib/cloudinary";
import { createImportDeps } from "@/modules/catalog/import-deps";
import { publishListings, retireListings, runImport, type ImportEntry } from "@/modules/catalog/import-paintings";
import { createTestDb, type TestDb } from "../helpers/test-db";

const url = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
const secret = "import-test-secret";

describe.skipIf(!url)("painting import (database)", () => {
  let t: TestDb;
  let dir: string;
  let entries: ImportEntry[];
  let uploads = 0;

  const fakeUpload = async (_bytes: Uint8Array, _filename: string, publicId: string) => {
    uploads += 1;
    const full = `hadiarts/paintings/${publicId}`;
    return {
      publicId: full,
      version: 1,
      signature: signParams({ public_id: full, version: 1 }, secret),
      width: 1280,
      height: 854,
    };
  };

  beforeAll(async () => {
    t = await createTestDb(url!);
    dir = await mkdtemp(path.join(tmpdir(), "paintings-"));
    await writeFile(path.join(dir, "horizental_landscape_50_x_60_cm.jpg"), "x");
    await writeFile(path.join(dir, "WhatsApp_Image.jpeg"), "x");
    entries = [
      {
        file: "horizental_landscape_50_x_60_cm.jpg",
        slug: `${t.qaPrefix}storm`,
        title: "QA Storm",
        summary: "A storm.",
        story: "A story.",
        medium: "Oil on canvas",
        alt: "A storm at sea",
        status: "published",
        isFeatured: false,
        sortOrder: -2_000_000_000,
      },
      {
        file: "WhatsApp_Image.jpeg",
        slug: `${t.qaPrefix}skip`,
        title: "QA Skip",
        summary: "",
        story: "",
        medium: "Oil on canvas",
        alt: "",
        status: "published",
        isFeatured: false,
        sortOrder: 0,
      },
    ];
  });

  afterAll(async () => {
    await t?.cleanup();
  });

  it("creates the painting with its photo, publishes it, and skips the nameless file", async () => {
    const deps = createImportDeps(t.db, {
      cloudinary: { cloudName: "demo", apiKey: "1", apiSecret: secret },
      imagesDir: dir,
      upload: fakeUpload,
    });
    const rows = await runImport(entries, deps);
    expect(rows.map((r) => [r.outcome, r.photo, r.status, r.size])).toEqual([
      ["created", "added", "published", "60 × 50 cm"],
      ["skipped", "-", "-", "?"],
    ]);
    const id = await t.productId(`${t.qaPrefix}storm`);
    const detail = await createImportDepsDetail(id);
    expect(detail).toMatchObject({ status: "published", categorySlug: "nature", widthCm: 60, heightCm: 50, photos: 1 });
  });

  it("changes nothing when run a second time", async () => {
    const deps = createImportDeps(t.db, {
      cloudinary: { cloudName: "demo", apiKey: "1", apiSecret: secret },
      imagesDir: dir,
      upload: fakeUpload,
    });
    const before = uploads;
    const rows = await runImport(entries.slice(0, 1), deps);
    expect(rows[0]).toMatchObject({ outcome: "already there", photo: "already has photos" });
    expect(uploads).toBe(before);
  });

  it("archives an earlier listing so it leaves the site", async () => {
    const deps = createImportDeps(t.db, {
      cloudinary: { cloudName: "demo", apiKey: "k", apiSecret: secret },
      imagesDir: dir,
      upload: fakeUpload,
    });
    const rows = await retireListings([`${t.qaPrefix}storm`, `${t.qaPrefix}nope`], deps);
    expect(rows).toEqual([
      { slug: `${t.qaPrefix}storm`, outcome: "archived" },
      { slug: `${t.qaPrefix}nope`, outcome: "not found" },
    ]);
    const id = (await deps.findExisting(`${t.qaPrefix}storm`))!.id;
    expect((await createImportDepsDetail(id))?.status).toBe("archived");
  });

  it("publishes a held listing again once it has a photo", async () => {
    const deps = createImportDeps(t.db, {
      cloudinary: { cloudName: "demo", apiKey: "k", apiSecret: secret },
      imagesDir: dir,
      upload: fakeUpload,
    });
    const rows = await publishListings([`${t.qaPrefix}storm`], deps);
    expect(rows).toEqual([{ slug: `${t.qaPrefix}storm`, outcome: "published" }]);
    const id = (await deps.findExisting(`${t.qaPrefix}storm`))!.id;
    expect((await createImportDepsDetail(id))?.status).toBe("published");
  });

  async function createImportDepsDetail(id: string) {
    const { createAdminCatalogRepository } = await import("@/modules/catalog/admin-catalog-repository");
    const repo = createAdminCatalogRepository(t.db);
    const painting = await repo.getForEdit(id);
    const categories = await repo.listCategories("painting");
    return {
      status: painting?.status,
      categorySlug: categories.find((c) => c.id === painting?.categoryId)?.slug,
      widthCm: painting?.attributes.widthCm,
      heightCm: painting?.attributes.heightCm,
      photos: painting?.images.length,
    };
  }
});
