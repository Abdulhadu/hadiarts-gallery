# M5 part 1: commission form, buyer photos, saved order, emails

> For agentic workers: REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** A buyer completes the 5-step form at /commission, uploads up to 10 photos to a private Cloudinary folder,
and sends it; the order is saved in one transaction with its photos and first status; the buyer gets a confirmation
email and Hadi an alert with the photos and a WhatsApp link. Hadi edits the price list in /admin/prices.

**Spec:** Claude Doc "HadiArts Gallery - Website Plan" (feature 1, data model, M5). Hadi's answers (2026-12-08):
admin price list filled later (form says Hadi will confirm the price until then); shipping quoted on the invoice
until M6; M5 in two parts; invoice payment by Payoneer and bank transfer (part 2).

## Global Constraints

- CLAUDE.md rules: Zod on every input, `withErrorHandling`, `requireAdmin` on admin actions, one short transaction
  per multi-table write with no network call inside, no customer data in logs, money in integer cents, files under
  300 lines, no comments, additive migrations.
- Types: memorial, pet, family, couple, abstract, landscape, copy. Sizes 12×16, 16×20, 18×24, 24×36, 30×40 in.
  Extras: extra figure, background change, rush. Photos: up to 10, JPG/PNG/WebP/HEIC, 10 MB each.
- Order number `HA-<year>-<0001>`; idempotent submit by `orders.idempotency_key`.
- Turnstile on the order form; Upstash rate limiting stays deferred (Hadi, 2026-12-06).

## Review Focus

1. Double submit (double tap, retry after a network error) creates one order, not two.
2. Forged or foreign photo ids (another session's folder, a painting photo, a bad signature) are refused.
3. An order is never lost because an email failed; the failure is logged without customer data.
4. Unpriced sizes never show $0; the summary says Hadi will confirm the price.
5. The form works at 320 px, by keyboard, and keeps answers when going back a step.

## Tasks

1. **Data (migration 0003):** `commission_options.background_change_cents` (default 0); `base_price_cents` nullable;
   5 painting sizes seeded without prices; sequence `order_number_seq`. Integration test: sizes present.
2. **Pricing:** `quoteCommission(option, extras)` → `{ totalCents | null, lines }`. Unit tests.
3. **Admin price list:** `/admin/prices`, dollars in, cents stored, Zod, `requireAdmin`, refresh /commission.
   Unit + guard + e2e.
4. **Photo session:** Turnstile check (`lib/turnstile.ts`, fetch injected; Cloudflare's always-pass test secret is
   accepted without a network call) → signed session (HMAC, 2 h) → upload signatures for
   `hadiarts/orders/<session>` with `type=authenticated`. Signed delivery URLs for private photos. Unit tests.
5. **Order service + repository:** validation, photo checks (signature, folder, count), quote from the price list,
   one transaction (order, photos, `new` status), idempotency, emails after commit. Unit + integration tests.
6. **Emails:** Resend through `lib/email.ts` (fetch injected), React Email templates for buyer and Hadi. Unit tests.
7. **/commission page:** 5 steps (React Hook Form + the shared Zod schema), photo uploads with progress, review,
   send, thank-you with the order number. E2e with Turnstile and Cloudinary stubbed: full order, validation,
   back keeps answers, double submit, phone layout.
8. **Verify, docs, deliver:** check, build, e2e; M5 file, PROJECT_PLAN, plan doc; copy to Hadi's folder.
