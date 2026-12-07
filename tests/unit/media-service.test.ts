import { beforeEach, describe, expect, it, vi } from "vitest";
import { signParams } from "@/lib/cloudinary";
import { createMediaService } from "@/modules/media/media-service";
import { FakeMediaStore } from "../fakes/fake-media-repository";

vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() } }));

const secret = "test-secret";
const productId = "11111111-1111-4111-8111-111111111111";

function upload(n: number, overrides: Record<string, unknown> = {}) {
  const publicId = `hadiarts/paintings/p${n}`;
  const version = 1700000000 + n;
  return {
    publicId,
    version,
    signature: signParams({ public_id: publicId, version }, secret),
    width: 1200,
    height: 1500,
    alt: `Painting photo ${n}`,
    ...overrides,
  };
}

let store: FakeMediaStore;
let destroy: ReturnType<typeof vi.fn<(cloudinaryId: string) => Promise<void>>>;
let service: ReturnType<typeof createMediaService>;

beforeEach(() => {
  store = new FakeMediaStore();
  destroy = vi.fn<(cloudinaryId: string) => Promise<void>>().mockResolvedValue(undefined);
  service = createMediaService(store, { secret, destroy });
});

describe("attach", () => {
  it("saves a genuine upload with its real size and orientation", async () => {
    const result = await service.attach(productId, upload(1));
    expect(result.ok && result.data).toMatchObject({ cloudinaryId: "hadiarts/paintings/p1", orientation: "portrait" });
  });

  it("refuses a forged upload", async () => {
    const result = await service.attach(productId, upload(1, { publicId: "hadiarts/paintings/forged" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("VALIDATION");
  });

  it("refuses an image outside the painting folder even with a valid signature", async () => {
    const publicId = "someone-else/evil";
    const bad = {
      ...upload(1),
      publicId,
      signature: signParams({ public_id: publicId, version: 1 }, secret),
      version: 1,
    };
    const result = await service.attach(productId, bad);
    expect(result.ok).toBe(false);
  });

  it("refuses the 13th photo", async () => {
    for (let n = 1; n <= 12; n++) await service.attach(productId, upload(n));
    const result = await service.attach(productId, upload(13));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe("CONFLICT");
      expect(result.error.message).toBe("A painting can have at most 12 photos");
    }
  });

  it("deletes a refused upload from Cloudinary so it is not left behind", async () => {
    for (let n = 1; n <= 12; n++) await service.attach(productId, upload(n));
    await service.attach(productId, upload(13));
    expect(destroy).toHaveBeenCalledWith("hadiarts/paintings/p13");
  });

  it("deletes the upload from Cloudinary when saving it fails", async () => {
    store.addIfRoom = async () => {
      throw new Error("database down");
    };
    const result = await service.attach(productId, upload(1));
    expect(result.ok).toBe(false);
    expect(destroy).toHaveBeenCalledWith("hadiarts/paintings/p1");
  });

  it("never deletes anything for a forged upload", async () => {
    await service.attach(productId, upload(1, { publicId: "hadiarts/paintings/someone-elses" }));
    expect(destroy).not.toHaveBeenCalled();
  });

  it("uses a default description when none is given", async () => {
    const result = await service.attach(productId, upload(1, { alt: "  " }));
    expect(result.ok && result.data.alt).toBe("Painting photo");
  });
});

describe("reorder", () => {
  it("applies an exact new order", async () => {
    const a = await service.attach(productId, upload(1));
    const b = await service.attach(productId, upload(2));
    if (!a.ok || !b.ok) throw new Error("setup failed");
    expect((await service.reorder(productId, [b.data.id, a.data.id])).ok).toBe(true);
    expect((await store.list(productId)).map((i) => i.id)).toEqual([b.data.id, a.data.id]);
  });

  it("refuses a list with a missing or foreign id and changes nothing", async () => {
    const a = await service.attach(productId, upload(1));
    const b = await service.attach(productId, upload(2));
    if (!a.ok || !b.ok) throw new Error("setup failed");
    const missing = await service.reorder(productId, [b.data.id]);
    const foreign = await service.reorder(productId, [b.data.id, "22222222-2222-4222-8222-222222222222"]);
    expect(missing.ok || foreign.ok).toBe(false);
    if (!missing.ok) expect(missing.error.code).toBe("VALIDATION");
    expect((await store.list(productId)).map((i) => i.id)).toEqual([a.data.id, b.data.id]);
  });
});

describe("setAlt", () => {
  it("trims and saves the description", async () => {
    const a = await service.attach(productId, upload(1));
    if (!a.ok) throw new Error("setup failed");
    await service.setAlt(productId, a.data.id, "  Close-up of the brushwork  ");
    expect((await store.list(productId))[0]?.alt).toBe("Close-up of the brushwork");
  });

  it("refuses a description over 200 characters", async () => {
    const a = await service.attach(productId, upload(1));
    if (!a.ok) throw new Error("setup failed");
    const result = await service.setAlt(productId, a.data.id, "x".repeat(201));
    expect(result.ok).toBe(false);
  });
});

describe("setKind", () => {
  it("marks a photo as the client's photo and back", async () => {
    const a = await service.attach(productId, upload(1));
    if (!a.ok) throw new Error("setup failed");
    expect((await service.setKind(productId, a.data.id, "reference")).ok).toBe(true);
    expect((await store.list(productId))[0]?.kind).toBe("reference");
    expect((await service.setKind(productId, a.data.id, "main")).ok).toBe(true);
    expect((await store.list(productId))[0]?.kind).toBe("main");
  });

  it("refuses an unknown kind and an unknown photo", async () => {
    const a = await service.attach(productId, upload(1));
    if (!a.ok) throw new Error("setup failed");
    const bad = await service.setKind(productId, a.data.id, "selfie");
    expect(!bad.ok && bad.error.code).toBe("VALIDATION");
    const missing = await service.setKind(productId, "22222222-2222-4222-8222-222222222222", "detail");
    expect(!missing.ok && missing.error.code).toBe("NOT_FOUND");
  });
});

describe("remove", () => {
  it("removes the photo and deletes it from Cloudinary", async () => {
    const a = await service.attach(productId, upload(1));
    if (!a.ok) throw new Error("setup failed");
    expect((await service.remove(productId, a.data.id)).ok).toBe(true);
    expect(destroy).toHaveBeenCalledWith("hadiarts/paintings/p1");
    expect(await store.list(productId)).toHaveLength(0);
  });

  it("still succeeds when Cloudinary deletion fails", async () => {
    destroy.mockRejectedValueOnce(new Error("network"));
    const a = await service.attach(productId, upload(1));
    if (!a.ok) throw new Error("setup failed");
    expect((await service.remove(productId, a.data.id)).ok).toBe(true);
  });

  it("returns NOT_FOUND for an unknown photo", async () => {
    const result = await service.remove(productId, "22222222-2222-4222-8222-222222222222");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.code).toBe("NOT_FOUND");
  });
});
