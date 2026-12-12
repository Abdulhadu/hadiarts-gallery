"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/auth";
import { layoutFromForm } from "@/modules/gallery3d/layout-service";
import { galleryLayoutService } from "@/modules/services";

export type LayoutState = { ok?: boolean; error?: string; at?: number };

export async function saveLayout(_previous: LayoutState, form: FormData): Promise<LayoutState> {
  await requireAdmin();
  const result = await galleryLayoutService().save(layoutFromForm(form));
  if (!result.ok) return { error: result.error.message, at: Date.now() };
  revalidatePath("/virtual-gallery");
  revalidatePath("/admin/gallery");
  return { ok: true, at: Date.now() };
}
