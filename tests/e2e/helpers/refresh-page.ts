import { readFileSync } from "node:fs";
import type { APIRequestContext } from "@playwright/test";

function previewModeId(): string {
  const manifest: { preview: { previewModeId: string } } = JSON.parse(
    readFileSync(".next/prerender-manifest.json", "utf8"),
  );
  return manifest.preview.previewModeId;
}

export async function refreshCachedPages(request: APIRequestContext, paths: string[]): Promise<void> {
  const headers = { "x-prerender-revalidate": previewModeId() };
  for (const path of paths) {
    const response = await request.get(path, { headers });
    if (!response.ok()) throw new Error(`Could not refresh ${path}: ${response.status()}`);
  }
}
