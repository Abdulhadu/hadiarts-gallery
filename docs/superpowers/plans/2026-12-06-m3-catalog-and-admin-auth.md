# M3 Part 2: catalog services and admin sign-in Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give M3 the catalog read and write services and a working, locked-down admin sign-in, so the admin pages and the gallery pages can be built on top.

**Architecture:** Each domain lives in `src/modules/<domain>`: a repository interface, a Drizzle implementation, and a service that takes the repository as an argument, so the logic is unit-tested with an in-memory fake and the SQL is integration-tested against the Neon staging branch. Auth.js v5 sends magic links through Resend, stores users and tokens with the Drizzle adapter, uses JWT sessions so middleware can guard `/admin` without a database call, and allows exactly one address (`ADMIN_EMAIL`).

**Tech Stack:** Next.js 15 App Router, Drizzle ORM on Neon, Zod 4, Auth.js v5 (`next-auth@beta`, `@auth/drizzle-adapter`), Resend, Vitest, Playwright.

**Spec:** Claude Doc "HadiArts Gallery - Website Plan" (https://claude.ai/artifact/LKpd5ueXB67MGHDdTNWmW3), sections Data model, Admin, Security, Engineering rules.

## Global Constraints

- TypeScript strict, no `any`, no code comments, files under about 300 lines.
- Every server function returns `Result<T>` through `withErrorHandling`.
- Every input validated with Zod on the server; every admin action checks the session.
- Money is integer cents plus a 3-letter currency code.
- Cursor pagination, never offset; no N+1 queries.
- Integration tests run only against the Neon `staging` branch, use the prefix `t_` for test data, and delete it after the run.
- No customer data in logs.

## Review Focus

- Admin email typed with capitals or spaces (`" Hadi27767@Gmail.com "`) must still be recognised; any other address must be refused.
- A tampered or garbage cursor in the URL must give a `VALIDATION` error, never a 500.
- Titles with accents, emoji or punctuation (`"Mère & Child — Oil!"`) must give a clean ASCII slug (`mere-child-oil`); a title with no usable letters must be refused.
- Two products saved with the same slug must give `CONFLICT`, including when the database unique index catches it (Postgres code `23505`).
- A negative price or a lower-case currency must be refused; publishing without a price is allowed (price on request).

---

### Task 1: Developer quick start

**Files:**

- Modify: `package.json` (scripts), `README.md`, `neon.ts`

- [ ] **Step 1:** Add script `"check": "pnpm format:check && pnpm lint && pnpm typecheck && pnpm test"`.
- [ ] **Step 2:** README gets a "Start the project" section at the top: `pnpm install` once, then `pnpm dev`, then open http://localhost:3000.
- [ ] **Step 3:** `neon.ts`: the branch named `staging` returns `{}` (no expiry); other new branches keep `ttl: "7d"`. Remove the generated comments.
- [ ] **Step 4:** Run `pnpm check`. Expected: all pass.

### Task 2: Slug and cursor helpers

**Files:**

- Create: `src/lib/slug.ts`, `src/lib/cursor.ts`
- Test: `tests/unit/slug.test.ts`, `tests/unit/cursor.test.ts`

**Interfaces:**

- Produces: `slugify(input: string): string` (throws `AppError("VALIDATION")` when empty after cleaning, max 120 chars); `encodeCursor(c: { sortOrder: number; id: string }): string`; `decodeCursor(raw: string): { sortOrder: number; id: string }` (throws `AppError("VALIDATION")` on any bad input).

- [ ] **Step 1:** Tests: `slugify("Mère & Child — Oil!")` is `"mere-child-oil"`; `slugify("  ")` throws VALIDATION; a 300-char title gives at most 120 chars with no trailing dash. `decodeCursor(encodeCursor({sortOrder: 3, id: uuid}))` round-trips; `decodeCursor("%%%")` and a valid base64 of `{"x":1}` both throw VALIDATION.
- [ ] **Step 2:** Run `pnpm test`. Expected: FAIL (modules missing).
- [ ] **Step 3:** Implement: NFKD normalise, strip combining marks, lower-case, non-alphanumerics to `-`, trim dashes. Cursor is base64url JSON validated by a Zod schema.
- [ ] **Step 4:** Run `pnpm test`. Expected: PASS.

### Task 3: Catalog read service

**Files:**

- Create: `src/modules/catalog/catalog-types.ts`, `src/modules/catalog/catalog-repository.ts`, `src/modules/catalog/catalog-service.ts`
- Test: `tests/unit/catalog-service.test.ts`, `tests/integration/catalog-repository.test.ts`, `tests/fakes/fake-catalog-repository.ts`

**Interfaces:**

- Produces: `type ProductCard = { id; slug; title; categorySlug; availability; priceCents: number | null; currency; attributes; media: { cloudinaryId; width; height; alt } | null; sortOrder }`; `type ProductDetail = Omit<ProductCard, "media" | "sortOrder"> & { summary: string | null; story: string | null; categoryName: string; media: { cloudinaryId; width; height; alt; kind }[] }`; `interface CatalogReader { listPublished(q: { typeKey: string; categorySlug?: string; after?: { sortOrder: number; id: string }; limit: number }): Promise<ProductCard[]>; findPublishedBySlug(slug: string): Promise<ProductDetail | null>; listFeatured(limit: number): Promise<ProductCard[]> }`; `createCatalogService(repo: CatalogReader)` returning `listGallery(input: { category?: string; cursor?: string; limit?: number }): Promise<Result<{ items: ProductCard[]; nextCursor: string | null }>>`, `getProduct(slug: string): Promise<Result<ProductDetail>>` (NOT_FOUND when missing), `getFeatured(): Promise<Result<ProductCard[]>>` (limit 6).
- `catalogRepository: CatalogReader` is the Drizzle implementation: one query per call, main image joined with a lateral subquery (no N+1), ordered by `(sort_order, id)`, keyset `where (sort_order, id) > (after)`.

- [ ] **Step 1:** Unit tests with the fake: limit defaults to 24 and is capped at 60; fetches `limit + 1` and returns `nextCursor` only when more exist; a bad cursor gives `ok: false` with `VALIDATION`; `getProduct("missing")` gives `NOT_FOUND`; category is passed through.
- [ ] **Step 2:** Integration test (skipped unless `DATABASE_URL` is set): seeds 3 `t_` products in Portraits, pages with limit 2, gets 2 then 1, deletes the `t_` rows in `afterAll`.
- [ ] **Step 3:** Run `pnpm test`. Expected: unit FAIL, integration SKIPPED.
- [ ] **Step 4:** Implement the types, repository and service.
- [ ] **Step 5:** Run `pnpm test` and `pnpm typecheck`. Expected: PASS.

### Task 4: Product write service

**Files:**

- Create: `src/modules/catalog/product-input.ts`, `src/modules/catalog/product-admin-repository.ts`, `src/modules/catalog/product-admin-service.ts`
- Test: `tests/unit/product-admin-service.test.ts`, `tests/fakes/fake-product-admin-repository.ts`

**Interfaces:**

- Produces: `productInput` Zod schema `{ typeKey; categoryId: uuid; title (2–160); slug? ; summary? (≤300); story?; status: draft|published|archived; availability; priceCents?: int ≥ 0; currency: /^[A-Z]{3}$/ default "USD"; attributes: unknown; isFeatured: boolean default false }`; `interface ProductWriter { slugExists(slug: string, exceptId?: string): Promise<boolean>; insert(row: NewProductRow): Promise<{ id: string }>; update(id: string, row: NewProductRow): Promise<boolean> }`; `createProductAdminService(repo: ProductWriter, now?: () => Date)` returning `createProduct(input: unknown)` and `updateProduct(id: string, input: unknown)`, both `Promise<Result<{ id: string; slug: string }>>`.
- Rules: slug = `slugify(input.slug ?? input.title)`; attributes parsed by `parseAttributes(typeKey, …)`; `publishedAt` set to `now()` when status is `published`, else null; existing slug → `CONFLICT`; repository errors with code `23505` → `CONFLICT`; `update` returning false → `NOT_FOUND`.

- [ ] **Step 1:** Tests for each rule above plus: negative price → VALIDATION; currency `"usd"` → VALIDATION; painting with `widthCm: -1` → VALIDATION; published without price → ok.
- [ ] **Step 2:** Run `pnpm test`. Expected: FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run `pnpm test`. Expected: PASS.

### Task 5: Admin sign-in and guard

**Files:**

- Create: `src/modules/auth/admin-email.ts`, `src/auth.ts`, `src/app/api/auth/[...nextauth]/route.ts`, `src/middleware.ts`, `src/app/admin/sign-in/page.tsx`, `src/app/admin/check-email/page.tsx`, `src/app/admin/(protected)/layout.tsx`, `src/app/admin/(protected)/page.tsx`
- Test: `tests/unit/admin-email.test.ts`, `tests/e2e/admin-guard.spec.ts`

**Interfaces:**

- Produces: `isAdminEmail(email: string | null | undefined, allowed: string | undefined): boolean` (trim, lower-case, exact match, false when either side is empty); `auth`, `signIn`, `signOut`, `handlers` from `src/auth.ts`; `requireAdmin(): Promise<Session>` that redirects to `/admin/sign-in` when there is no admin session.
- Auth.js: Resend provider (`from: EMAIL_FROM`), Drizzle adapter on our `users/accounts/sessions/verification_tokens` tables, `session.strategy: "jwt"`, `signIn` callback returns `isAdminEmail(...)`, pages `{ signIn: "/admin/sign-in", verifyRequest: "/admin/check-email", error: "/admin/sign-in" }`.
- Middleware matches `/admin/:path*` except `/admin/sign-in` and `/admin/check-email`; no session → redirect to `/admin/sign-in`.

- [ ] **Step 1:** Unit tests: `isAdminEmail(" Hadi27767@Gmail.com ", "hadi27767@gmail.com")` true; another address false; `isAdminEmail("a@b.com", undefined)` false; empty email false.
- [ ] **Step 2:** E2E: `/admin` without a session lands on `/admin/sign-in` showing an email field and a "Send sign-in link" button; the sign-in page has `noindex`.
- [ ] **Step 3:** Run tests. Expected: FAIL.
- [ ] **Step 4:** Implement.
- [ ] **Step 5:** Run `pnpm check`, `pnpm build`, `pnpm test:e2e`. Expected: PASS.
- [ ] **Step 6:** Update `docs/milestones/M3.md` (ticks and manual testing guide), `docs/PROJECT_PLAN.md` change log and the Claude Doc.
