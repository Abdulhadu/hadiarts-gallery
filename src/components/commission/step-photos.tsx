"use client";

import { useEffect, useRef, useState } from "react";
import type { UseFormReturn } from "react-hook-form";
import { refreshUploadPermit, startPhotoSession, type UploadPermit } from "@/app/(site)/commission/actions";
import { MAX_PHOTOS, PHOTO_REQUIRED, type PhotoUpload } from "@/modules/commission/order-schema";
import type { OrderForm } from "./commission-form";
import { FieldError, StepHeading } from "./form-ui";
import { Turnstile } from "./turnstile";
import { checkPhotoFile, uploadPhoto } from "./upload";

type Item = { key: string; name: string; preview: string; progress: number; upload?: PhotoUpload; error?: string };
type Permit = Extract<UploadPermit, { ok: true }> & { at: number };

const PERMIT_MS = 50 * 60 * 1000;

export function StepPhotos({
  form,
  siteKey,
  onBusy,
}: {
  form: UseFormReturn<OrderForm>;
  siteKey: string;
  onBusy: (busy: boolean) => void;
}) {
  const [items, setItems] = useState<Item[]>([]);
  const [permit, setPermit] = useState<Permit | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const type = form.watch("type");
  const errors = form.formState.errors;

  const { setValue, formState } = form;
  const validate = formState.isSubmitted;
  useEffect(() => {
    setValue(
      "photos",
      items.flatMap((item) => (item.upload ? [item.upload] : [])),
      { shouldValidate: validate },
    );
    onBusy(items.some((item) => !item.upload && !item.error));
  }, [items, setValue, onBusy, validate]);

  function update(key: string, change: Partial<Item>) {
    setItems((all) => all.map((item) => (item.key === key ? { ...item, ...change } : item)));
  }

  async function verified(token: string) {
    setProblem(null);
    const started = await startPhotoSession(token);
    if (!started.ok) return setProblem(started.error);
    setPermit({ ...started, at: Date.now() });
    form.setValue("photoSession", started.token, { shouldValidate: form.formState.isSubmitted });
  }

  async function freshPermit(): Promise<Permit | null> {
    if (!permit) return null;
    if (Date.now() - permit.at < PERMIT_MS) return permit;
    const next = await refreshUploadPermit(permit.token);
    if (!next.ok) {
      setProblem(next.error);
      return null;
    }
    const renewed = { ...next, at: Date.now() };
    setPermit(renewed);
    return renewed;
  }

  async function add(files: FileList | null) {
    if (!files?.length) return;
    const room = MAX_PHOTOS - items.length;
    if (room <= 0) return setProblem(`You can add up to ${MAX_PHOTOS} photos.`);
    const chosen = Array.from(files).slice(0, room);
    setProblem(files.length > room ? `Only the first ${room} were added; the limit is ${MAX_PHOTOS} photos.` : null);
    const current = await freshPermit();
    if (!current) return;
    const added = chosen.map((file) => ({
      file,
      item: {
        key: crypto.randomUUID(),
        name: file.name,
        preview: URL.createObjectURL(file),
        progress: 0,
        error: checkPhotoFile(file) ?? undefined,
      },
    }));
    setItems((all) => [...all, ...added.map((a) => a.item)]);
    await Promise.all(
      added
        .filter(({ item }) => !item.error)
        .map(({ file, item }) =>
          uploadPhoto(file, current.upload, (progress) => update(item.key, { progress }))
            .then((upload) => update(item.key, { upload, progress: 1 }))
            .catch((error: Error) => update(item.key, { error: error.message })),
        ),
    );
  }

  function remove(key: string) {
    const gone = items.find((item) => item.key === key);
    if (gone) URL.revokeObjectURL(gone.preview);
    setItems((all) => all.filter((item) => item.key !== key));
  }

  const required = PHOTO_REQUIRED.includes(type);
  return (
    <div>
      <StepHeading
        title="Photos and notes"
        intro={`${required ? "Add 1 to" : "Optional: add up to"} ${MAX_PHOTOS} clear photos. Daylight photos taken at eye level work best. Your photos stay private.`}
      />
      {!permit ? (
        <div className="mt-6">
          <p className="text-graphite text-sm">A quick check that you are not a robot opens the photo upload.</p>
          <Turnstile siteKey={siteKey} onToken={(token) => void verified(token)} onError={setProblem} />
        </div>
      ) : (
        <div className="mt-6">
          <button
            type="button"
            disabled={items.length >= MAX_PHOTOS}
            onClick={() => input.current?.click()}
            className="border-charcoal/30 bg-canvas hover:border-sienna flex min-h-24 w-full flex-col items-center justify-center rounded-[2px] border border-dashed px-4 text-center disabled:opacity-50"
          >
            <span className="font-medium">{items.length >= MAX_PHOTOS ? "Photo limit reached" : "Choose photos"}</span>
            <span className="text-graphite mt-1 text-sm">JPG, PNG, WebP or HEIC, up to 10 MB each</span>
          </button>
          <input
            ref={input}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif"
            className="sr-only"
            aria-hidden="true"
            tabIndex={-1}
            data-testid="photo-input"
            onChange={(event) => {
              void add(event.target.files);
              event.target.value = "";
            }}
          />
        </div>
      )}
      <FieldError id="photo-problem" message={problem ?? errors.photoSession?.message} />
      {items.length ? (
        <ul aria-live="polite" className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {items.map((item) => (
            <li key={item.key} className="border-charcoal/10 bg-canvas relative border p-2">
              <div className="bg-wall flex aspect-square items-center justify-center overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={item.preview}
                  alt={`Your photo ${item.name}`}
                  className="h-full w-full object-cover"
                  onError={(e) => (e.currentTarget.style.visibility = "hidden")}
                />
              </div>
              <p className="mt-2 truncate text-xs">{item.name}</p>
              <p className={item.error ? "text-xs text-[#a3341f]" : "text-graphite text-xs"}>
                {item.error ?? (item.upload ? "Uploaded" : `Uploading ${Math.round(item.progress * 100)}%`)}
              </p>
              {!item.upload && !item.error ? (
                <div className="bg-sienna mt-1 h-1" style={{ width: `${Math.round(item.progress * 100)}%` }} />
              ) : null}
              <button
                type="button"
                onClick={() => remove(item.key)}
                aria-label={`Remove ${item.name}`}
                className="bg-charcoal/80 absolute top-3 right-3 flex h-8 w-8 items-center justify-center rounded-full text-sm text-white"
              >
                ✕
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <FieldError id="photos-error" message={errors.photos?.message ?? errors.photos?.root?.message} />
      <label className="mt-8 block font-medium">
        Notes for Hadi
        <span className="text-graphite block text-sm font-normal">
          Names, ages, eye colour, what to keep or leave out, where it will hang.
        </span>
        <textarea
          {...form.register("notes")}
          rows={5}
          maxLength={2000}
          className="border-charcoal/25 bg-canvas mt-2 block w-full rounded-[2px] border p-3 text-base"
        />
      </label>
      <FieldError id="notes-error" message={errors.notes?.message} />
    </div>
  );
}
