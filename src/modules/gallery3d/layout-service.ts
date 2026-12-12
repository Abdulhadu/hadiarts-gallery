import type { GalleryLayout } from "@/db/schema/content";
import { AppError, withErrorHandling, type Result } from "@/lib/errors";
import { checkLayout, editorRooms, type EditorData, type LayoutPainting, type LayoutRoom } from "./layout-editor";

export type GalleryLayoutStore = {
  rooms(): Promise<LayoutRoom[]>;
  paintings(): Promise<LayoutPainting[]>;
  latest(): Promise<GalleryLayout | null>;
  publish(layout: GalleryLayout): Promise<void>;
};

const ROOM_FIELD = "room:";

function ids(value: FormDataEntryValue | null): string[] {
  return typeof value === "string" ? value.split(",").filter(Boolean) : [];
}

export function layoutFromForm(form: FormData): unknown {
  const wings: { categoryId: string; productIds: string[] }[] = [];
  for (const [key, value] of form.entries())
    if (key.startsWith(ROOM_FIELD)) wings.push({ categoryId: key.slice(ROOM_FIELD.length), productIds: ids(value) });
  return { wings, featured: ids(form.get("featured")) };
}

export function createGalleryLayoutService(store: GalleryLayoutStore) {
  return {
    editor(): Promise<Result<EditorData>> {
      return withErrorHandling("gallery3d.layoutEditor", async () => {
        const [rooms, paintings, layout] = await Promise.all([store.rooms(), store.paintings(), store.latest()]);
        return editorRooms(rooms, paintings, layout);
      });
    },

    save(input: unknown): Promise<Result<GalleryLayout>> {
      return withErrorHandling("gallery3d.saveLayout", async () => {
        const checked = checkLayout(input, await store.paintings());
        if (!checked.ok) throw new AppError("VALIDATION", checked.error.message);
        await store.publish(checked.data);
        return checked.data;
      });
    },
  };
}
