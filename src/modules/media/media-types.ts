import type { Orientation } from "./orientation";

export const PHOTO_KINDS = ["main", "detail", "wall", "reference"] as const;
export type PhotoKind = (typeof PHOTO_KINDS)[number];

export const MAX_PHOTOS = 12;

export type PaintingImage = {
  id: string;
  cloudinaryId: string;
  width: number;
  height: number;
  alt: string;
  sortOrder: number;
  kind: PhotoKind | "process";
  orientation: Orientation;
};

export type NewImage = { cloudinaryId: string; width: number; height: number; alt: string };

export interface MediaStore {
  list(productId: string): Promise<PaintingImage[]>;
  addIfRoom(productId: string, image: NewImage, max: number): Promise<PaintingImage | null>;
  reorder(productId: string, ids: string[]): Promise<boolean>;
  updateAlt(productId: string, id: string, alt: string): Promise<boolean>;
  setKind(productId: string, id: string, kind: PhotoKind): Promise<boolean>;
  remove(productId: string, id: string): Promise<{ cloudinaryId: string } | null>;
}
