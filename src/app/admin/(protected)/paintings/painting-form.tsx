"use client";

import { useActionState } from "react";
import type { AdminPaintingDetail, CategoryOption } from "@/modules/catalog/admin-catalog-repository";
import { savePainting, type SaveState } from "./actions";
import { Field, inputClass } from "./field";

type Props = { categories: CategoryOption[]; painting?: AdminPaintingDetail };

const AVAILABILITY = [
  ["available", "Available"],
  ["sold", "Sold"],
  ["commission_sample", "Commission sample"],
  ["made_to_order", "Made to order"],
] as const;

const STATUS = [
  ["draft", "Draft (hidden)"],
  ["published", "Published"],
  ["archived", "Archived"],
] as const;

function initialValues(painting?: AdminPaintingDetail): Record<string, string> {
  if (!painting) return { frame: "walnut", availability: "available", status: "draft", sortOrder: "0" };
  const a = painting.attributes;
  return {
    title: painting.title,
    slug: painting.slug,
    categoryId: painting.categoryId,
    summary: painting.summary ?? "",
    story: painting.story ?? "",
    medium: String(a.medium ?? ""),
    widthCm: String(a.widthCm ?? ""),
    heightCm: String(a.heightCm ?? ""),
    year: String(a.year ?? ""),
    frame: String(a.frame ?? "none"),
    price: painting.priceCents === null ? "" : (painting.priceCents / 100).toFixed(2),
    availability: painting.availability,
    status: painting.status,
    sortOrder: String(painting.sortOrder),
    isFeatured: painting.isFeatured ? "on" : "",
  };
}

export function PaintingForm({ categories, painting }: Props) {
  const [state, action, pending] = useActionState<SaveState, FormData>(savePainting, {});
  const v = state.values ?? initialValues(painting);
  const e = state.fields ?? {};
  const invalid = (name: string) => ({
    "aria-invalid": Boolean(e[name]),
    "aria-describedby": e[name] ? `${name}-error` : undefined,
  });
  const formKey = JSON.stringify(v);

  return (
    <form key={formKey} action={action} className="grid max-w-3xl gap-6 md:grid-cols-2" noValidate>
      {painting ? <input type="hidden" name="id" value={painting.id} /> : null}
      {state.error && !Object.keys(e).length ? (
        <p role="alert" className="bg-canvas border-l-2 border-[#a3341f] px-4 py-3 text-sm md:col-span-2">
          {state.error}
        </p>
      ) : null}

      <Field id="title" label="Title" error={e.title} className="md:col-span-2">
        <input id="title" name="title" defaultValue={v.title} className={inputClass} {...invalid("title")} />
      </Field>

      <Field id="categoryId" label="Category" error={e.categoryId}>
        <select
          id="categoryId"
          name="categoryId"
          defaultValue={v.categoryId ?? ""}
          className={inputClass}
          {...invalid("categoryId")}
        >
          <option value="">Choose…</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>

      <Field id="medium" label="Medium" error={e.medium} hint="For example: Oil on canvas">
        <input id="medium" name="medium" defaultValue={v.medium} className={inputClass} {...invalid("medium")} />
      </Field>

      <Field id="widthCm" label="Width (cm)" error={e.widthCm}>
        <input
          id="widthCm"
          name="widthCm"
          inputMode="decimal"
          defaultValue={v.widthCm}
          className={inputClass}
          {...invalid("widthCm")}
        />
      </Field>

      <Field id="heightCm" label="Height (cm)" error={e.heightCm}>
        <input
          id="heightCm"
          name="heightCm"
          inputMode="decimal"
          defaultValue={v.heightCm}
          className={inputClass}
          {...invalid("heightCm")}
        />
      </Field>

      <Field id="year" label="Year (optional)" error={e.year}>
        <input
          id="year"
          name="year"
          inputMode="numeric"
          defaultValue={v.year}
          className={inputClass}
          {...invalid("year")}
        />
      </Field>

      <Field id="frame" label="Frame" error={e.frame}>
        <select id="frame" name="frame" defaultValue={v.frame} className={inputClass}>
          <option value="walnut">Walnut wood</option>
          <option value="gold">Gold</option>
          <option value="black">Black lacquer</option>
          <option value="none">Not chosen (walnut)</option>
        </select>
      </Field>

      <Field id="price" label="Price (USD)" error={e.price} hint="Leave empty for price on request">
        <input
          id="price"
          name="price"
          inputMode="decimal"
          defaultValue={v.price}
          className={inputClass}
          {...invalid("price")}
        />
      </Field>

      <Field id="availability" label="Availability">
        <select id="availability" name="availability" defaultValue={v.availability} className={inputClass}>
          {AVAILABILITY.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </Field>

      <Field id="status" label="Status">
        <select id="status" name="status" defaultValue={v.status} className={inputClass}>
          {STATUS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </Field>

      <Field id="sortOrder" label="Position" error={e.sortOrder} hint="Lower numbers show first">
        <input
          id="sortOrder"
          name="sortOrder"
          inputMode="numeric"
          defaultValue={v.sortOrder}
          className={inputClass}
          {...invalid("sortOrder")}
        />
      </Field>

      {painting ? (
        <Field id="slug" label="Web address" hint="Changing it breaks links already shared" className="md:col-span-2">
          <input id="slug" name="slug" defaultValue={v.slug} className={inputClass} />
        </Field>
      ) : null}

      <Field id="summary" label="Short description" error={e.summary} className="md:col-span-2">
        <input id="summary" name="summary" defaultValue={v.summary} className={inputClass} {...invalid("summary")} />
      </Field>

      <Field id="story" label="Story behind the painting" className="md:col-span-2">
        <textarea id="story" name="story" rows={5} defaultValue={v.story} className={`${inputClass} h-auto py-2`} />
      </Field>

      <label className="flex items-center gap-3 md:col-span-2">
        <input type="checkbox" name="isFeatured" defaultChecked={v.isFeatured === "on"} className="h-5 w-5" />
        Show on the home page (featured)
      </label>

      <div className="md:col-span-2">
        <button
          type="submit"
          disabled={pending}
          className="bg-sienna text-canvas hover:bg-sienna-deep inline-flex min-h-12 items-center justify-center rounded-[2px] px-8 font-medium disabled:opacity-60"
        >
          {pending ? "Saving…" : painting ? "Save painting" : "Create painting"}
        </button>
      </div>
    </form>
  );
}
