# M3 Part 3: admin painting screens with image upload Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Hadi signs in to /admin and creates, edits and publishes paintings himself: title, category, details, price, and any number of photos up to 12, each kept in its real shape (square, portrait or landscape).

**Architecture:** The browser uploads photos straight to Cloudinary with a signature the server creates for a signed-in admin only, then hands the result back to a server action. The action checks Cloudinary's response signature before saving the image's id, width and height. Shape is never typed in: it is worked out from width and height. Admin pages are server components over the catalog services, and every server action calls `requireAdmin()`.

**Tech Stack:** Next.js 15 server actions, Drizzle on Neon, Cloudinary signed uploads, Auth.js JWT sessions, Vitest, Playwright.

**Spec:** Claude Doc "HadiArts Gallery - Website Plan", sections Admin, Data model, Security; `CLAUDE.md`.

## Global Constraints

- Every server action calls `requireAdmin()` first; inputs validated with Zod; results are `Result<T>`.
- Prices are typed in dollars in the form and stored as integer cents.
- Up to 12 photos per painting; formats jpg, jpeg, png, webp; uploads go to the Cloudinary folder `hadiarts/paintings`.
- The first photo by sort order is the main photo everywhere.
- Saving a painting revalidates `/`, `/gallery` and the painting's page.
- No code comments; files under about 300 lines; no N+1 queries.

## Review Focus

- A forged upload result (someone posting a made-up public id) must be refused: the response signature must match.
- A 13th photo must be refused with a clear message, and the count must hold even when two uploads finish at once.
- A price typed as `450`, `450.5` or `1,200` must store 45000, 45050 and 120000 cents; `-5` or `abc` must be refused.
- Reordering with an id list that does not match the painting's photos exactly must be refused, not half-applied.
- A server action called without an admin session must be refused, even if the page was loaded earlier.

---

### Task 1: Cloudinary helpers

**Files:** Create `src/lib/cloudinary.ts`, `src/modules/media/orientation.ts`. Test `tests/unit/cloudinary.test.ts`, `tests/unit/orientation.test.ts`.

**Interfaces — Produces:**

- `signParams(params: Record<string, string | number>, secret: string): string` — sorted `key=value` joined by `&`, secret appended, SHA-1 hex.
- `createUploadSignature(config: CloudinaryConfig, now: Date): { cloudName; apiKey; timestamp; folder; allowedFormats; signature }`.
- `verifyUploadResponse(r: { publicId: string; version: number; signature: string }, secret: string): boolean` — signs `{ public_id, version }`, constant-time compare.
- `imageUrl(cloudName: string, publicId: string, width: number): string` — `https://res.cloudinary.com/<cloud>/image/upload/c_limit,w_<w>,q_auto,f_auto/<publicId>`.
- `orientationOf(width: number, height: number): "square" | "portrait" | "landscape"` — square when the long side is at most 5% longer.

- [ ] Tests: Cloudinary's documented example (`eager=w_400,h_300,c_pad|w_260,h_200,c_crop`, `public_id=sample_image`, `timestamp=1315060510`, secret `abcd`) gives `bfd09f95f331f558cbd1320e67aa8d488770583e`; a tampered version fails verification; 1000×1040 is square, 1000×1500 portrait, 1500×1000 landscape; URL for width 800 matches the pattern.
- [ ] Run, watch fail, implement, run, pass.

### Task 2: Media repository and service

**Files:** Create `src/modules/media/media-types.ts`, `media-repository.ts`, `media-service.ts`. Test `tests/unit/media-service.test.ts`, `tests/integration/media-repository.test.ts`, fake `tests/fakes/fake-media-repository.ts`.

**Interfaces — Produces:**

- `type PaintingImage = { id; cloudinaryId; width; height; alt; sortOrder; orientation }`.
- `interface MediaStore { list(productId): Promise<PaintingImage[]>; addIfRoom(productId, image, max: number): Promise<PaintingImage | null>; reorder(productId, ids: string[]): Promise<boolean>; updateAlt(productId, id, alt): Promise<boolean>; remove(productId, id): Promise<{ cloudinaryId: string } | null> }`.
- `createMediaService(store, { secret, destroy })` with `attach(productId, upload)`, `reorder(productId, ids)`, `setAlt(productId, id, alt)`, `remove(productId, id)`; all `Result<…>`.
- `addIfRoom` runs one INSERT … SELECT … WHERE count < max, so two uploads at once cannot pass 12; new image goes last.
- `reorder` is one transaction and returns false unless `ids` is exactly the painting's image set.
- `remove` deletes the row, then calls `destroy(cloudinaryId)`; a destroy failure is logged, not shown as a failure.

- [ ] Tests: forged signature → VALIDATION; 13th → CONFLICT "A painting can have at most 12 photos"; reorder with a missing or foreign id → VALIDATION and nothing changes; alt text trimmed, 1–200 chars; destroy failure still returns ok. Integration: concurrent `addIfRoom` at 11 photos adds exactly one; reorder persists; remove returns the Cloudinary id.
- [ ] Run, watch fail, implement, run, pass.

### Task 3: Admin catalog reads

**Files:** Create `src/modules/catalog/admin-catalog-repository.ts`. Test `tests/integration/admin-catalog-repository.test.ts`.

**Interfaces — Produces:** `listForAdmin(): Promise<AdminPaintingRow[]>` (all statuses, main image, image count, one query, ordered by `sort_order, created_at desc`); `getForEdit(id): Promise<AdminPaintingDetail | null>` (product + category + images); `listCategories(typeKey): Promise<{ id; name; slug }[]>`.

- [ ] Tests: drafts and published both listed; image count correct; categories in sort order; unknown id → null.
- [ ] Run, watch fail, implement, run, pass.

### Task 4: Painting form, actions and pages

**Files:** Create `src/modules/catalog/painting-form.ts`, `src/app/admin/(protected)/paintings/{page.tsx,new/page.tsx,[id]/page.tsx,actions.ts,painting-form.tsx}`, admin nav in the protected layout. Test `tests/unit/painting-form.test.ts`, `tests/e2e/admin-paintings.spec.ts`, `tests/e2e/helpers/admin-session.ts`.

**Interfaces — Produces:** `paintingFromForm(form: FormData): unknown` → input for `productInput` (dollars → cents, attributes from medium/width/height/year/frame, checkbox → boolean, empty strings → undefined); actions `savePainting(prev, form)` (create or update by hidden `id`, then redirect to the edit page with `?saved=1`).

- [ ] Tests: price parsing per Review Focus; blank optional fields become undefined. E2E (signed in with a session cookie minted from `AUTH_SECRET`): create a draft → lands on edit page showing "Saved"; it appears in the list as Draft; publish → status Published; a missing title shows the field error; signed-out POST to the action is refused.
- [ ] Run, watch fail, implement, run, pass.

### Task 5: Photo manager

**Files:** Create `src/app/admin/(protected)/paintings/[id]/photos.tsx` (client), photo actions in `actions.ts`. Test e2e in `tests/e2e/admin-paintings.spec.ts` with images seeded in the database.

- [ ] Uploads several files one by one with a progress line per file, shows each photo in its real shape with its orientation label, "Main photo" on the first, up/down buttons, alt text field, remove with confirm.
- [ ] E2E: seeded photos show in order with Square / Portrait / Landscape labels; "Move down" changes the order after reload; remove takes it away. Real uploads are tested by hand (manual guide), since Cloudinary is not reachable from CI.
- [ ] Run, watch fail, implement, run, pass.

### Task 6: Home page from the database

**Files:** Modify `src/app/(site)/page.tsx`, `src/components/home/featured-works.tsx`; create `src/modules/catalog/catalog.ts` (server-only wiring). Test `tests/e2e/home.spec.ts`.

- [ ] Featured paintings come from `getFeatured()`; each card keeps the photo's real shape; when there are none (or no database), the current placeholders show. Revalidated by `savePainting`.
- [ ] E2E: a featured painting seeded in the database appears on the home page with its title.
- [ ] Run, watch fail, implement, run, pass. Then update M3 docs, the manual testing guide, PROJECT_PLAN and the Claude Doc.
