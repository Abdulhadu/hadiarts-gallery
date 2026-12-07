"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { PaintingImage } from "@/modules/media/media-types";
import { MAX_PHOTOS, type PhotoKind } from "@/modules/media/media-types";
import { ORIENTATION_LABEL } from "@/modules/media/orientation";
import { attachPhoto, describePhoto, getUploadSignature, movePhotos, removePhoto, setPhotoKind } from "../actions";

type Photo = PaintingImage & { url: string };
type Props = { productId: string; title: string; images: Photo[] };
type Line = { name: string; state: "uploading" | "done" | "failed"; message?: string };

const MAX_BYTES = 10 * 1024 * 1024;
const KIND_OPTIONS: [PhotoKind, string][] = [
  ["main", "The painting"],
  ["detail", "Close-up detail"],
  ["wall", "On a wall"],
  ["reference", "Client's photo (before)"],
];

const ACCEPT = "image/jpeg,image/png,image/webp";

async function uploadToCloudinary(file: File) {
  const s = await getUploadSignature();
  const body = new FormData();
  body.set("file", file);
  body.set("api_key", s.apiKey);
  body.set("timestamp", String(s.timestamp));
  body.set("folder", s.folder);
  body.set("allowed_formats", s.allowedFormats);
  body.set("signature", s.signature);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${s.cloudName}/image/upload`, { method: "POST", body });
  const json = (await response.json()) as {
    public_id?: string;
    version?: number;
    signature?: string;
    width?: number;
    height?: number;
    error?: { message?: string };
  };
  if (!response.ok) throw new Error(json.error?.message ?? "Cloudinary refused the upload");
  return {
    publicId: json.public_id,
    version: json.version,
    signature: json.signature,
    width: json.width,
    height: json.height,
  };
}

export function Photos({ productId, title, images }: Props) {
  const router = useRouter();
  const [photos, setPhotos] = useState(images);
  const [lines, setLines] = useState<Line[]>([]);
  const [error, setError] = useState<string>();
  const [busy, startTransition] = useTransition();

  const setLine = (index: number, line: Line) => setLines((all) => all.map((l, i) => (i === index ? line : l)));

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    const room = Math.max(MAX_PHOTOS - photos.length, 0);
    const list = Array.from(files).slice(0, room);
    const skipped = Array.from(files).slice(room);
    const offset = lines.length;
    setLines((all) => [
      ...all,
      ...list.map((f) => ({ name: f.name, state: "uploading" as const })),
      ...skipped.map((f) => ({ name: f.name, state: "failed" as const, message: "Photo limit reached, not uploaded" })),
    ]);
    for (const [i, file] of list.entries()) {
      if (file.size > MAX_BYTES) {
        setLine(offset + i, { name: file.name, state: "failed", message: "Larger than 10 MB" });
        continue;
      }
      try {
        const upload = await uploadToCloudinary(file);
        const result = await attachPhoto(productId, { ...upload, alt: title });
        if (!result.ok) throw new Error(result.error.message);
        setPhotos((all) => [...all, { ...result.data, url: URL.createObjectURL(file) }]);
        setLine(offset + i, { name: file.name, state: "done" });
      } catch (e) {
        setLine(offset + i, {
          name: file.name,
          state: "failed",
          message: e instanceof Error ? e.message : "Upload failed",
        });
      }
    }
    router.refresh();
  }

  function move(index: number, by: -1 | 1) {
    const next = [...photos];
    const [item] = next.splice(index, 1);
    next.splice(index + by, 0, item!);
    const previous = photos;
    setPhotos(next);
    startTransition(async () => {
      const result = await movePhotos(
        productId,
        next.map((p) => p.id),
      );
      if (!result.ok) {
        setPhotos(previous);
        setError(result.error.message);
      }
    });
  }

  function remove(photo: Photo) {
    if (!window.confirm("Remove this photo? It is also deleted from Cloudinary.")) return;
    startTransition(async () => {
      const result = await removePhoto(productId, photo.id);
      if (result.ok) setPhotos((all) => all.filter((p) => p.id !== photo.id));
      else setError(result.error.message);
    });
  }

  function describe(photo: Photo, alt: string) {
    if (alt.trim() === photo.alt) return;
    startTransition(async () => {
      const result = await describePhoto(productId, photo.id, alt);
      if (result.ok) setPhotos((all) => all.map((p) => (p.id === photo.id ? { ...p, alt: alt.trim() } : p)));
      else setError(result.error.message);
    });
  }

  function changeKind(photo: Photo, kind: PhotoKind) {
    startTransition(async () => {
      const result = await setPhotoKind(productId, photo.id, kind);
      if (result.ok) setPhotos((all) => all.map((p) => (p.id === photo.id ? { ...p, kind } : p)));
      else setError(result.error.message);
    });
  }

  const full = photos.length >= MAX_PHOTOS;

  return (
    <div className="mt-6 space-y-6">
      <label
        className={`border-charcoal/30 bg-canvas flex min-h-24 cursor-pointer flex-col items-center justify-center border border-dashed px-4 text-center text-sm ${full ? "pointer-events-none opacity-50" : "hover:border-sienna"}`}
      >
        <span className="font-medium">{full ? "Photo limit reached" : "Choose photos to upload"}</span>
        <span className="text-graphite mt-1">JPG, PNG or WebP, up to 10 MB each</span>
        <input
          type="file"
          accept={ACCEPT}
          multiple
          disabled={full}
          className="sr-only"
          onChange={(event) => {
            void onFiles(event.target.files);
            event.target.value = "";
          }}
        />
      </label>

      {lines.length ? (
        <ul aria-live="polite" className="space-y-1 text-sm">
          {lines.map((line, i) => (
            <li key={i} className={line.state === "failed" ? "text-[#a3341f]" : "text-graphite"}>
              {line.name}: {line.state === "uploading" ? "uploading…" : line.state === "done" ? "added" : line.message}
            </li>
          ))}
        </ul>
      ) : null}

      {error ? (
        <p role="alert" className="text-sm text-[#a3341f]">
          {error}
        </p>
      ) : null}

      {photos.length === 0 ? (
        <p className="text-graphite text-sm">No photos yet. The painting needs at least one before it is published.</p>
      ) : (
        <ol className="space-y-5" aria-busy={busy}>
          {photos.map((photo, index) => (
            <li key={photo.id} className="border-charcoal/10 bg-canvas border p-4">
              <div className="flex gap-4">
                <div className="bg-wall flex h-32 w-32 shrink-0 items-center justify-center">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.url}
                    alt={photo.alt}
                    width={photo.width}
                    height={photo.height}
                    className="max-h-32 max-w-32 object-contain"
                  />
                </div>
                <div className="min-w-0 flex-1 text-sm">
                  {index === photos.findIndex((p) => p.kind !== "reference") ? (
                    <p className="text-sienna font-medium">Main photo</p>
                  ) : null}
                  <p>{ORIENTATION_LABEL[photo.orientation]}</p>
                  <p className="text-graphite">
                    {photo.width} × {photo.height} px
                  </p>
                  <div className="mt-3 flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={index === 0 || busy}
                      onClick={() => move(index, -1)}
                      className="underline disabled:opacity-40"
                    >
                      Move up
                    </button>
                    <button
                      type="button"
                      disabled={index === photos.length - 1 || busy}
                      onClick={() => move(index, 1)}
                      className="underline disabled:opacity-40"
                    >
                      Move down
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => remove(photo)}
                      className="text-[#a3341f] underline"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
              <label className="mt-3 block text-xs font-medium">
                What this photo shows
                <select
                  value={photo.kind === "process" ? "detail" : photo.kind}
                  disabled={busy}
                  onChange={(event) => changeKind(photo, event.target.value as PhotoKind)}
                  className="border-charcoal/20 mt-1 block h-10 w-full rounded-[2px] border px-3 text-sm font-normal"
                >
                  {KIND_OPTIONS.map(([value, label]) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label className="mt-3 block text-xs font-medium">
                Description for screen readers
                <input
                  defaultValue={photo.alt}
                  maxLength={200}
                  onBlur={(event) => describe(photo, event.target.value)}
                  className="border-charcoal/20 mt-1 block h-10 w-full rounded-[2px] border px-3 text-sm font-normal"
                />
              </label>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
