# M4 part 2: full-screen viewer, room mock-up, before-and-after, related paintings

> For agentic workers: REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** Close M4: every painting opens full screen with zoom; painting pages show the painting on a wall at true
scale, a before-and-after slider when a client photo exists, and 4 related paintings; /portraits shows
before-and-after pairs.

**Architecture:** Pure helpers in `src/modules/catalog/viewer.ts` and `room-scale.ts` (unit tested). One new media
kind `reference` (client's photo) set from the admin photo list. Repository gains `listRelated` and
`listBeforeAfter`, each one query. Client components: `PhotoViewer`, `BeforeAfter`; server component `RoomPreview`.

**Tech stack:** Next.js 15, Drizzle, Tailwind 4, Vitest, Playwright.

**Spec:** Claude Doc "HadiArts Gallery - Website Plan" (page table rows /art/[slug], /portraits, /abstract; M4).

## Global Constraints

- CLAUDE.md code rules: no comments, files under 300 lines, `withErrorHandling`, Zod on every input,
  `requireAdmin` in every action, no N+1, additive migrations only.
- Motion is slow and soft (400 ms) and off under reduced motion.
- Works at 320 px wide; no horizontal scroll; touch and keyboard both supported.

## Review Focus

1. A painting whose only photo is a client photo: no broken main image, no slider.
2. Viewer with one photo: no previous/next; zoom and pan never push the image fully off screen.
3. Paintings with no size or extreme sizes (10 cm, 400 cm): room preview hidden or clamped, never overflowing.
4. Related paintings when the category has fewer than 4: filled from other categories, never the painting itself,
   never drafts or photo-less paintings.
5. Client photos never appear as a card's main image in gallery, home or related lists.

## Tasks

### Task 1: Media kind `reference` and admin control

- Migration `0002_media_reference`: `ALTER TYPE media_kind ADD VALUE 'reference'`, plus index
  `products_type_status_sort_idx (product_type_id, status, sort_order, id)` (carried from M3 review).
- `MediaStore.setKind(productId, id, kind)`, `mediaService.setKind` (Zod enum `PHOTO_KINDS`), admin action
  `setPhotoKind` with `requireAdmin` and page refresh; select in `photos.tsx` (Painting, Detail, On a wall,
  Client's photo).
- Card main image and painting main photo skip `reference`.
- Tests: media-service unit (invalid kind rejected), media-repository integration (kind saved, other product's
  photo untouched), catalog-repository integration (reference photo never the card image).

### Task 2: Related paintings

- `CatalogReader.listRelated(productId, categorySlug, limit)`: published, has photo, not itself, same category
  first, then sort order; one query. `catalogService.getRelated`.
- Integration test: same-category first, fills from others, excludes self, drafts, photo-less.

### Task 3: Room preview

- `roomScale({widthCm,heightCm})` → `{ widthPct, heightPct } | null` against a 300 cm wide, 250 cm high wall,
  painting capped at 90% wall width and 70% wall height, null without size.
- `RoomPreview` server component: wall, 200 cm sofa, painting image in its frame at scale, caption with size.
- Unit tests for scale, cap and missing size.

### Task 4: Full-screen viewer

- `viewer.ts`: `clampZoom(z)` 1..4, `step(index, delta, count)` wraps, `clampPan(pan, zoom, box)`.
- `PhotoViewer` client component: dialog, zoom buttons, double-click/tap toggles 2x, wheel and pinch zoom, drag to
  pan, arrows and Escape, "2 of 5" counter, focus to close button, body scroll lock.
- Unit tests for helpers; e2e: open, zoom in, next, Escape, works on phone.

### Task 5: Before-and-after

- `BeforeAfter` client component: two images, range input (keyboard accessible) moving a divider.
- Painting page shows it when it has a reference photo and a painting photo.
- `listBeforeAfter(categorySlug, limit)` for /portraits, one query; section shown only when pairs exist.
- Tests: integration for the query; e2e for slider keyboard move.

### Task 6: Verify and document

- `pnpm check`, build, full e2e at 320/390/1280 widths; M4 ticked, PROJECT_PLAN change log, manual guide.
