import type { MediaStore, NewImage, PaintingImage, PhotoKind } from "@/modules/media/media-types";
import { orientationOf } from "@/modules/media/orientation";

export class FakeMediaStore implements MediaStore {
  readonly images = new Map<string, PaintingImage[]>();
  private seq = 0;

  async list(productId: string): Promise<PaintingImage[]> {
    return [...(this.images.get(productId) ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);
  }

  async addIfRoom(productId: string, image: NewImage, max: number): Promise<PaintingImage | null> {
    const current = this.images.get(productId) ?? [];
    if (current.length >= max) return null;
    const added: PaintingImage = {
      ...image,
      id: `00000000-0000-4000-8000-${String(++this.seq).padStart(12, "0")}`,
      sortOrder: current.length,
      kind: "main",
      orientation: orientationOf(image.width, image.height),
    };
    this.images.set(productId, [...current, added]);
    return added;
  }

  async reorder(productId: string, ids: string[]): Promise<boolean> {
    const current = this.images.get(productId) ?? [];
    const known = new Set(current.map((i) => i.id));
    if (ids.length !== current.length || new Set(ids).size !== ids.length || !ids.every((id) => known.has(id))) {
      return false;
    }
    this.images.set(
      productId,
      current.map((image) => ({ ...image, sortOrder: ids.indexOf(image.id) })),
    );
    return true;
  }

  async updateAlt(productId: string, id: string, alt: string): Promise<boolean> {
    const image = (this.images.get(productId) ?? []).find((i) => i.id === id);
    if (!image) return false;
    image.alt = alt;
    return true;
  }

  async setKind(productId: string, id: string, kind: PhotoKind): Promise<boolean> {
    const image = (this.images.get(productId) ?? []).find((i) => i.id === id);
    if (!image) return false;
    image.kind = kind;
    return true;
  }

  async remove(productId: string, id: string): Promise<{ cloudinaryId: string } | null> {
    const current = this.images.get(productId) ?? [];
    const image = current.find((i) => i.id === id);
    if (!image) return null;
    this.images.set(
      productId,
      current.filter((i) => i.id !== id),
    );
    return { cloudinaryId: image.cloudinaryId };
  }
}
