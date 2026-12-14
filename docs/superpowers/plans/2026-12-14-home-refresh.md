# Home page refresh Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Real paintings in the hero, a CSS 3D category ring, a mixed "On the walls now", a home FAQ accordion and a
Fiverr reviews wall.

**Architecture:** One new repository query ranks published paintings per category and feeds the ring and the wall;
a second fetches the hero set by slug. Reviews are a typed content module plus Cloudinary images uploaded by a
GitHub workflow. Client components only where motion or toggling needs them.

**Tech Stack:** Next.js 15, React 19, Tailwind 4, Drizzle, Vitest, Playwright.

**Spec:** `docs/superpowers/specs/2026-12-14-home-refresh-design.md`

## Global Constraints

- No three.js outside /virtual-gallery; no new runtime dependency.
- No comments, files under about 300 lines, TypeScript strict, no `any`.
- No invented review content; only 4+ star reviews shown; count and average from all reviews.
- Reduced motion: nothing auto-advances or spins.
- Every image has width and height (or a fixed aspect box).
- Copy passes the humanizer rules: no em or en dashes, sentence case.

## Review Focus

- Fewer than 2 hero paintings found in the database: hero still renders the first one (or the portrait) without errors.
- A category with no paintings (portraits today): ring and wall skip it, the link still shows.
- Database unavailable at build: home renders with the hero portrait, no ring images, no wall, FAQ and reviews.
- Review photo missing (text-only review): shown as a note card, never a broken image.
- Phone width 360 px: no horizontal page scroll from the ring or the reviews wall.

---

### Task 1: Mixed and by-slug catalog queries

**Files:** Modify `src/modules/catalog/catalog-types.ts`, `catalog-repository.ts`, `catalog-service.ts`,
`tests/fakes/fake-catalog-repository.ts`. Test `tests/integration/catalog-repository.test.ts`, unit test for the
service interleave in `tests/unit/home-mix.test.ts`.

**Interfaces:**

- Produces: `CatalogReader.listTopPerCategory(perCategory: number): Promise<ProductCard[]>` (featured first, then
  sort order, per category), `CatalogReader.listBySlugs(slugs: readonly string[]): Promise<ProductCard[]>`;
  `interleaveByCategory(cards: readonly ProductCard[]): ProductCard[]` in `src/modules/catalog/home-mix.ts`;
  service `getHomeMix(): Result<ProductCard[]>` (6 per category, interleaved) and `getBySlugs(slugs)` keeping the
  requested order.

- [ ] Tests: `listTopPerCategory(1)` returns one painting per category, featured one first; `listBySlugs` returns
      only published ones; `interleaveByCategory` of [a1,a2,n1,c1] is [a1,n1,c1,a2].
- [ ] Implement with a `row_number() over (partition by category_id order by is_featured desc, sort_order, id)`
      subquery inside the existing `cards()` filter.
- [ ] Run `pnpm test` for those files; commit.

### Task 2: Hero rotation

**Files:** Create `src/modules/catalog/hero-selection.ts`, `src/components/home/hero-rotator.tsx` (client);
modify `src/components/home/hero.tsx`, `src/app/(site)/page.tsx`. Test `tests/unit/hero-selection.test.ts`,
`tests/e2e/home.spec.ts`.

**Interfaces:**

- Produces: `HERO_SLUGS: readonly string[]` (13 slugs in Hadi's order), `HERO_PORTRAIT: HeroSlide`,
  `type HeroSlide = { key; title; label; href; image: { src; srcSet?; width; height; alt } }`,
  `toHeroSlides(cards, cloudName): HeroSlide[]` which orders by `HERO_SLUGS` and inserts the portrait after the
  first nature slide.

- [ ] Test: slides follow `HERO_SLUGS` order, skip missing slugs, always contain the portrait.
- [ ] Rotator: 6 s interval, blur crossfade, frame aspect animates to the slide's width/height, pause on
      hover/focus, prev/next buttons, `aria-live="polite"` caption, no autoplay with reduced motion. First slide
      rendered on the server with `fetchPriority="high"`.
- [ ] e2e: hero shows a painting caption link and the next button changes the caption.

### Task 3: Painting ring ("What I paint")

**Files:** Create `src/components/home/painting-ring.tsx` (client), replace `category-tiles.tsx` use. Test e2e in
`tests/e2e/home.spec.ts`.

- [ ] Ring of up to 24 slides from `getHomeMix`, CSS `rotateY(i*360/n) translateZ(r)`, slow spin via CSS
      animation paused on hover and reduced motion; category buttons set `data-active` to dim others and rotate the
      active group to the front. Centre: heading "What I paint" and links to the 4 categories.
- [ ] e2e: the 4 category links are visible and no horizontal scroll at 360 px.

### Task 4: Mixed wall

**Files:** Modify `src/components/home/featured-works.tsx` (server) and add `show-more.tsx` (client).

- [ ] First 12 of `getHomeMix`, next 12 hidden behind "Show more"; prominent "View the full gallery" button.
- [ ] Update `tests/e2e/home-featured.spec.ts` expectation (featured painting still shows); e2e for "Show more".

### Task 5: FAQ accordion

**Files:** Create `src/components/home/home-faq.tsx`; uses `faqItems`.

- [ ] `details/summary` list of all items, link "All questions" to /faq. e2e: clicking a question reveals its answer.

### Task 6: Reviews data, import workflow and wall

**Files:** Create `content/reviews/fiverr.json` (from Hadi's export plus image sizes), `src/modules/content/reviews.ts`
(Zod schema, `visibleReviews`, `reviewStats`), `scripts/import-reviews.ts`, `.github/workflows/import-reviews.yml`,
`src/components/home/reviews-wall.tsx`; remove `reviews-strip.tsx`.

**Interfaces:** `reviewStats(all) => { count: number; average: number }` (average rounded to 1 decimal),
`visibleReviews(all) => Review[]` (stars >= 4, newest first).

- [ ] Unit tests: stats over the 53 reviews, filter excludes 2, 2.3, 3, 3.7, schema rejects missing fields.
- [ ] Workflow uploads each photo to `hadiarts/reviews/review-<n>` and prints sizes; sizes written back into JSON.
- [ ] Wall: horizontal snap scroller, photo reviews framed with label card, text-only as notes, arrows, Fiverr link.

### Task 7: Checks, docs, deploy

- [ ] `pnpm check`, e2e, Lighthouse home, phone check in the browser, Unslop audit, docs and change log, push,
      live verification.
