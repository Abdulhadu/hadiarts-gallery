const PRICE = /^(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?$/;

function text(form: FormData, key: string): string | undefined {
  const value = form.get(key);
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed === "" ? undefined : trimmed;
}

function number(form: FormData, key: string): number | undefined {
  const value = text(form, key);
  return value === undefined ? undefined : Number(value);
}

export function parsePrice(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (trimmed === "") return undefined;
  if (!PRICE.test(trimmed)) return Number.NaN;
  return Math.round(Number(trimmed.replaceAll(",", "")) * 100);
}

export function paintingFromForm(form: FormData): unknown {
  const price = text(form, "price");
  return {
    typeKey: "painting",
    categoryId: text(form, "categoryId"),
    title: text(form, "title"),
    slug: text(form, "slug"),
    summary: text(form, "summary"),
    story: text(form, "story"),
    status: text(form, "status"),
    availability: text(form, "availability"),
    priceCents: price === undefined ? undefined : parsePrice(price),
    isFeatured: form.get("isFeatured") === "on",
    sortOrder: number(form, "sortOrder"),
    attributes: {
      medium: text(form, "medium"),
      widthCm: number(form, "widthCm"),
      heightCm: number(form, "heightCm"),
      year: number(form, "year"),
      frame: text(form, "frame"),
    },
  };
}
