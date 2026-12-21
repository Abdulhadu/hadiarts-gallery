"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/auth";
import { createUploadSignature, type UploadSignature } from "@/lib/cloudinary";
import type { Result } from "@/lib/errors";
import { fieldErrors, type FieldErrors } from "@/modules/catalog/form-errors";
import { paintingFromForm } from "@/modules/catalog/painting-form";
import type { PaintingImage } from "@/modules/media/media-types";
import { cloudinaryConfig, mediaService, productAdminService } from "@/modules/services";

export type SaveState = { error?: string; fields?: FieldErrors; values?: Record<string, string> };

function refresh(id: string, slug?: string) {
  revalidatePath("/");
  revalidatePath("/gallery");
  revalidatePath("/virtual-gallery");
  revalidatePath("/sitemap.xml");
  revalidatePath("/(site)/[category]", "page");
  revalidatePath("/(site)/gallery/after/[cursor]", "page");
  revalidatePath("/(site)/[category]/after/[cursor]", "page");
  revalidatePath("/(site)/art/[slug]", "page");
  revalidatePath("/admin/paintings");
  revalidatePath(`/admin/paintings/${id}`);
  if (slug) revalidatePath(`/art/${slug}`);
}

function echo(form: FormData): Record<string, string> {
  const values: Record<string, string> = {};
  for (const [key, value] of form.entries()) if (typeof value === "string") values[key] = value;
  return values;
}

export async function savePainting(_previous: SaveState, form: FormData): Promise<SaveState> {
  await requireAdmin();
  const id = form.get("id");
  const input = paintingFromForm(form);
  const service = productAdminService();
  const result =
    typeof id === "string" && id ? await service.updateProduct(id, input) : await service.createProduct(input);
  if (!result.ok) {
    return { error: result.error.message, fields: fieldErrors(result.error), values: echo(form) };
  }
  refresh(result.data.id, result.data.slug);
  redirect(`/admin/paintings/${result.data.id}?saved=1`);
}

export async function getUploadSignature(): Promise<UploadSignature> {
  await requireAdmin();
  return createUploadSignature(cloudinaryConfig(), new Date());
}

export async function attachPhoto(productId: string, upload: unknown): Promise<Result<PaintingImage>> {
  await requireAdmin();
  const result = await mediaService().attach(productId, upload);
  if (result.ok) refresh(productId);
  return result;
}

export async function movePhotos(productId: string, order: string[]): Promise<Result<true>> {
  await requireAdmin();
  const result = await mediaService().reorder(productId, order);
  if (result.ok) refresh(productId);
  return result;
}

export async function describePhoto(productId: string, imageId: string, alt: string): Promise<Result<true>> {
  await requireAdmin();
  return mediaService().setAlt(productId, imageId, alt);
}

export async function setPhotoKind(productId: string, imageId: string, kind: string): Promise<Result<true>> {
  await requireAdmin();
  const result = await mediaService().setKind(productId, imageId, kind);
  if (result.ok) refresh(productId);
  return result;
}

export async function removePhoto(productId: string, imageId: string): Promise<Result<true>> {
  await requireAdmin();
  const result = await mediaService().remove(productId, imageId);
  if (result.ok) refresh(productId);
  return result;
}
