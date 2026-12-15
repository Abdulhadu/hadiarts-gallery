# Custom size with wall preview Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let buyers order a custom canvas size, set by typing, drawing on a life-size wall or picking a preset, priced from the admin size table.

**Architecture:** A pure `custom-size` module prices any width and height against the admin price rows; the order schema and service accept `sizeKey: "custom"` with inches; the form gets a Custom size card and an on-demand wall modal drawn in SVG with pointer events.

**Tech Stack:** Next.js 15, TypeScript strict, Zod, react-hook-form, Vitest, Playwright.

**Spec:** docs/superpowers/specs/2026-12-15-custom-size-design.md

## Global Constraints

- No comments, files under about 300 lines, no `any`, Zod on the server.
- Money in integer cents. Custom smallest-tier surcharge: 1000 cents.
- Minimum 8 x 10 in, maximum side 120 in, priced up to 36 x 48 in, above that a quote.
- Modal code loaded only when opened; Lighthouse 90+ on mobile for /commission.

## Review Focus

- Portrait vs landscape input (30 x 24 must price like 24 x 30).
- cm input rounding (61 x 76 cm becomes 24 x 29.9 in, priced as 24 x 36).
- An inactive standard size is skipped when matching.
- Switching from Custom back to a standard size must not keep stale custom numbers in the order.
- Touch drawing on a phone must not scroll the page.

---

### Task 1: Pricing module

**Files:** Create `src/modules/commission/custom-size.ts`; Test `tests/unit/custom-size.test.ts`

**Produces:**

- `CUSTOM_MIN = { short: 8, long: 10 }`, `CUSTOM_MAX_SIDE = 120`, `CUSTOM_PRICED_MAX = { short: 36, long: 48 }`, `SMALL_SURCHARGE_CENTS = 1000`
- `inchesFrom(value: number, unit: "in" | "cm"): number` (1 decimal)
- `matchCustomSize(w: number, h: number, rows: PriceRow[]): CustomMatch` where `CustomMatch = { kind: "too-small" } | { kind: "quote" } | { kind: "priced"; row: PriceRow; label: string }`
- `customOption(w, h, rows): PriceOption | null` (null when too small)
- `customLabel(w, h): string` → `"24 × 30 in (custom)"`
- `sizeText(selections: Record<string, unknown>): string | null`

Tests: 10 x 12 → $110; 12 x 16 exact → $100; 16 x 20 → $120; 30 x 24 → $180; 10 x 30 → $180; 34 x 46 → $250 with label "30 × 40 in"; 37 x 48 → quote; 7 x 20 → too small; inactive 16x20 skipped; extras copied from matched row; sizeText for custom and standard.

### Task 2: Order schema and service

**Files:** Modify `order-schema.ts`, `order-service.ts`, `order-types.ts`, `invoice.ts`, `order-admin-repository.ts`, `order-admin-types.ts`, admin orders page; Tests in existing unit files.

`sizeKey` accepts `"custom"`; `customWidthIn`, `customHeightIn` optional numbers 1..120. When custom: both required, at least 8 x 10. Service prices with `customOption`, stores the inches in selections, uses `customLabel` for emails. Invoice subject and admin list use `sizeText`.

### Task 3: Geometry for the wall

**Files:** Create `src/modules/commission/wall-geometry.ts`; Test `tests/unit/wall-geometry.test.ts`

**Produces:** `snap(v)`, `rectFromPoints(a, b)`, `resizeFrom(anchor, p)`, `moveRect(rect, p, offset, wallIn)`, `defaultPlacement(w, h, wallIn)` (centred above the 84 in sofa, bottom 46 in from the floor, kept inside the wall).

### Task 4: Form card and wall modal

**Files:** Create `src/components/commission/custom-size/{custom-size-card,wall-modal,wall-scene,room-art,use-wall-draw}.tsx`; Modify `step-choices.tsx`, `commission-form.tsx`, `step-review.tsx`, `step-details.tsx`.

The card shows inputs, unit switch, live price and "See it on your wall". The modal uses `<dialog>` with Type size / Draw / Ready sizes, wall height, live size and price, and "Use this size" ("Done, use this size" in Draw).

### Task 5: End-to-end, checks, docs, deploy

`tests/e2e/custom-size.spec.ts` on desktop and mobile: type a size and see the price; draw on the wall and see the fields filled; pick A2; send an order and find the inches in `selections`. Then lint, typecheck, unit, e2e, Lighthouse, docs and change log, merge, deploy, live check.
