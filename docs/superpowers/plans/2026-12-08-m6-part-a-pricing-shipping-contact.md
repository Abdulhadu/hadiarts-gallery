# M6 part A: shipping rate table, calculator, pricing page, contact page

> For agentic workers: REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** Hadi enters his DHL quotes in /admin/shipping (zones of countries; per zone a price range per package
type and maximum size). Buyers see a shipping estimate for their country and size on /pricing and in step 4 of the
commission form. /pricing shows the price table by size and number of people or pets, and the extras. /contact has
a short protected form that emails Hadi, plus email and WhatsApp.

**Spec:** Claude Doc plan: feature 3 (calculator from Hadi's rate table, by zone and tube or crate, price range),
page table rows 9 and 13, data model `shipping_zones` and `shipping_rates`, M6.

## Global Constraints

- CLAUDE.md rules (Zod, `withErrorHandling`, `requireAdmin`, money in cents, no customer data in logs, under 300
  lines, no comments, additive migrations).
- Nothing Hadi has not stated is published: no invented rates, delivery times or response times. Missing figures
  show an honest "Hadi will quote" line.
- 320 px phones and keyboard use.

## Rulings

- The estimate lists every package type Hadi has a rate for at that size (tube, crate, box), instead of guessing
  how he packs a painting. Cost if wrong: one filter.
- A rate fits when its maximum size is at least the painting's longest side; the smallest fitting rate is used.
- A country may sit in only one zone; saving a zone that repeats a country of another zone is refused.
- Part B (About, Reviews, FAQ, Policies, Thank you) waits for Hadi's content; the content list is in
  `docs/CONTENT_NEEDED.md`.

## Review Focus

1. Country in no zone, size above every rate, zone without rates: an honest "Hadi will quote" line, never $0.
2. Min above max, negative or non-numeric amounts, unknown country codes, duplicate country across zones.
3. Contact form: empty, very long or HTML message; email failure shows WhatsApp instead of losing the message.
4. Pricing table when some sizes are unpriced or switched off.
5. Calculator and forms at 320 px.

## Tasks

1. `estimateShipping` pure calculator. Unit tests.
2. Shipping repository and service (zones and rates). Integration and unit tests.
3. /admin/shipping screen and actions. Guard tests, e2e.
4. /pricing page (price table, extras, calculator) and the estimate in commission step 4. Unit and e2e.
5. /contact page with Turnstile and email. Unit and e2e.
6. Verify (check, build, e2e on desktop and phones), docs, content list, deliver.
