import { describe, expect, it, vi } from "vitest";
import type { Result } from "@/lib/errors";
import {
  publishListings,
  retireListings,
  runImport,
  type ImportDeps,
  type ImportEntry,
} from "@/modules/catalog/import-paintings";

const ok = <T>(data: T): Result<T> => ({ ok: true, data });
const fail = (message: string): Result<never> => ({
  ok: false,
  error: { code: "UPSTREAM", message, status: 502, requestId: "r" },
});

function entry(overrides: Partial<ImportEntry> = {}): ImportEntry {
  return {
    file: "horizental_landscape_50_x_60_cm.jpg",
    slug: "storm-whale",
    title: "The Whale and the Ship",
    summary: "A whale arches over a ship.",
    story: "Story.",
    medium: "Oil on canvas",
    alt: "A whale over a ship in a storm",
    status: "published",
    isFeatured: true,
    sortOrder: 1,
    ...overrides,
  };
}

function deps(overrides: Partial<ImportDeps> = {}) {
  const calls: string[] = [];
  const base: ImportDeps = {
    categoryIdFor: vi.fn(async (slug: string) => `cat-${slug}`),
    findExisting: vi.fn(async () => null),
    createProduct: vi.fn(async (input: unknown) => {
      calls.push(`create:${(input as { status: string }).status}`);
      return ok({ id: "p1", slug: "storm-whale" });
    }),
    updateProduct: vi.fn(async (_id: string, input: unknown) => {
      calls.push(`update:${(input as { status: string }).status}`);
      return ok({ id: "p1", slug: "storm-whale" });
    }),
    readImage: vi.fn(async () => new Uint8Array([1])),
    upload: vi.fn(async () => {
      calls.push("upload");
      return { publicId: "hadiarts/paintings/storm-whale", version: 1, signature: "s", width: 1280, height: 854 };
    }),
    attach: vi.fn(async () => {
      calls.push("attach");
      return ok(true as const);
    }),
  };
  return { deps: { ...base, ...overrides }, calls };
}

describe("runImport", () => {
  it("creates a draft, attaches the photo, then publishes, with size and category from the file name", async () => {
    const { deps: d, calls } = deps();
    const [row] = await runImport([entry()], d);
    expect(calls).toEqual(["create:draft", "upload", "attach", "update:published"]);
    expect(d.categoryIdFor).toHaveBeenCalledWith("nature");
    expect(d.createProduct).toHaveBeenCalledWith(
      expect.objectContaining({
        typeKey: "painting",
        categoryId: "cat-nature",
        slug: "storm-whale",
        attributes: { medium: "Oil on canvas", widthCm: 60, heightCm: 50, frame: "none" },
      }),
    );
    expect(d.upload).toHaveBeenCalledWith(new Uint8Array([1]), "horizental_landscape_50_x_60_cm.jpg", "storm-whale");
    expect(row).toMatchObject({
      outcome: "created",
      photo: "added",
      category: "nature",
      size: "60 × 50 cm",
      status: "published",
    });
  });

  it("keeps a painting as a draft when its photo fails, and reports why", async () => {
    const { deps: d, calls } = deps({ attach: vi.fn(async () => fail("Cloudinary refused")) });
    const [row] = await runImport([entry()], d);
    expect(calls).toEqual(["create:draft", "upload"]);
    expect(row).toMatchObject({ outcome: "created", photo: "failed: Cloudinary refused", status: "draft" });
  });

  it("does nothing for a painting that already has photos", async () => {
    const { deps: d, calls } = deps({ findExisting: vi.fn(async () => ({ id: "p1", photoCount: 2 })) });
    const [row] = await runImport([entry()], d);
    expect(calls).toEqual([]);
    expect(row).toMatchObject({ outcome: "already there", photo: "already has photos" });
  });

  it("adds the photo to an existing painting that has none, then publishes", async () => {
    const { deps: d, calls } = deps({ findExisting: vi.fn(async () => ({ id: "p1", photoCount: 0 })) });
    const [row] = await runImport([entry()], d);
    expect(calls).toEqual(["upload", "attach", "update:published"]);
    expect(row).toMatchObject({ outcome: "already there", photo: "added", status: "published" });
  });

  it("skips a file whose name has no category or size and says what is missing", async () => {
    const { deps: d, calls } = deps();
    const [row] = await runImport([entry({ file: "WhatsApp_Image_2022-09-03_at_1.04.05_PM.jpeg" })], d);
    expect(calls).toEqual([]);
    expect(row).toMatchObject({ outcome: "skipped", photo: "-" });
    expect(row?.note).toContain("no category or size");
  });

  it("lets the manifest fill in what the file name lacks", async () => {
    const { deps: d } = deps();
    const [row] = await runImport(
      [entry({ file: "WhatsApp_Image.jpeg", category: "nature", widthCm: 70, heightCm: 50 })],
      d,
    );
    expect(row).toMatchObject({ outcome: "created", size: "70 × 50 cm", category: "nature" });
  });

  it("reports a failed creation and carries on with the next painting", async () => {
    const createProduct = vi
      .fn()
      .mockResolvedValueOnce(fail("Another painting already uses this slug"))
      .mockResolvedValueOnce(ok({ id: "p2", slug: "second" }));
    const { deps: d } = deps({ createProduct });
    const rows = await runImport([entry(), entry({ slug: "second" })], d);
    expect(rows.map((r) => r.outcome)).toEqual(["failed: Another painting already uses this slug", "created"]);
  });
});

describe("runImport with several photos and a chosen availability", () => {
  it("uploads every panel of a triptych in order and publishes once all are attached", async () => {
    const { deps: d, calls } = deps();
    const [row] = await runImport(
      [
        entry({
          file: "music-center.jpg",
          slug: "music-triptych",
          category: "abstract",
          widthCm: 120,
          heightCm: 90,
          availability: "made_to_order",
          extraPhotos: [
            { file: "music-left.jpg", alt: "Left panel" },
            { file: "music-right.jpg", alt: "Right panel" },
          ],
        }),
      ],
      d,
    );
    expect(calls).toEqual([
      "create:draft",
      "upload",
      "attach",
      "upload",
      "attach",
      "upload",
      "attach",
      "update:published",
    ]);
    expect(d.readImage).toHaveBeenNthCalledWith(2, "music-left.jpg");
    expect(d.upload).toHaveBeenNthCalledWith(3, expect.anything(), "music-right.jpg", "music-triptych-3");
    expect(d.attach).toHaveBeenNthCalledWith(2, "p1", expect.objectContaining({ alt: "Left panel" }));
    expect(d.createProduct).toHaveBeenCalledWith(expect.objectContaining({ availability: "made_to_order" }));
    expect(row).toMatchObject({ photo: "added 3", status: "published", size: "120 × 90 cm" });
  });

  it("keeps the painting hidden when one panel fails to upload", async () => {
    let n = 0;
    const { deps: d, calls } = deps({
      upload: vi.fn(async () => {
        n += 1;
        if (n === 2) throw new Error("network");
        return { publicId: "x", version: 1, signature: "s", width: 10, height: 10 };
      }),
    });
    const [row] = await runImport([entry({ extraPhotos: [{ file: "b.jpg", alt: "b" }] })], d);
    expect(calls).not.toContain("update:published");
    expect(row?.status).toBe("draft");
    expect(row?.photo).toMatch(/failed: network/);
  });

  it("defaults to available when no availability is given", async () => {
    const { deps: d } = deps();
    await runImport([entry()], d);
    expect(d.createProduct).toHaveBeenCalledWith(expect.objectContaining({ availability: "available" }));
  });
});

describe("retireListings", () => {
  it("archives each listing that exists and reports the ones it cannot find", async () => {
    const archived: string[] = [];
    const rows = await retireListings(["old-a", "missing", "old-b"], {
      findExisting: async (slug) => (slug === "missing" ? null : { id: `id-${slug}`, photoCount: 1 }),
      archive: async (id) => {
        archived.push(id);
      },
    });
    expect(archived).toEqual(["id-old-a", "id-old-b"]);
    expect(rows).toEqual([
      { slug: "old-a", outcome: "archived" },
      { slug: "missing", outcome: "not found" },
      { slug: "old-b", outcome: "archived" },
    ]);
  });

  it("carries on after one archive fails", async () => {
    const rows = await retireListings(["x", "y"], {
      findExisting: async (slug) => ({ id: slug, photoCount: 0 }),
      archive: async (id) => {
        if (id === "x") throw new Error("db down");
      },
    });
    expect(rows).toEqual([
      { slug: "x", outcome: "failed: db down" },
      { slug: "y", outcome: "archived" },
    ]);
  });
});

describe("publishListings", () => {
  it("publishes each listing that exists and reports the ones it cannot find", async () => {
    const published: string[] = [];
    const rows = await publishListings(["a", "gone"], {
      findExisting: async (slug) => (slug === "gone" ? null : { id: `id-${slug}`, photoCount: 1 }),
      publish: async (id) => {
        published.push(id);
      },
    });
    expect(published).toEqual(["id-a"]);
    expect(rows).toEqual([
      { slug: "a", outcome: "published" },
      { slug: "gone", outcome: "not found" },
    ]);
  });

  it("will not publish a listing that has no photo", async () => {
    const rows = await publishListings(["bare"], {
      findExisting: async () => ({ id: "x", photoCount: 0 }),
      publish: async () => {
        throw new Error("should not be called");
      },
    });
    expect(rows).toEqual([{ slug: "bare", outcome: "skipped: no photo" }]);
  });
});
