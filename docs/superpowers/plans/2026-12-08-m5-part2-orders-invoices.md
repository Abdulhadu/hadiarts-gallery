# M5 part 2: orders screen, statuses, invoice PDF

> For agentic workers: REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** Hadi sees every order in /admin/orders, opens one to see the buyer, choices, notes, private photos,
status history and invoices, moves it through the statuses, opens a WhatsApp chat with the summary typed, sets the
final price and shipping, and presses Send invoice: the buyer gets a PDF invoice by email with Hadi's payment
details.

**Spec:** Claude Doc plan, feature 2 and M5. Statuses: New, Quoted, Paid, Sketch sent, Painting, Shipped,
Delivered, Cancelled; every change logged with time and who made it. Invoice PDF with @react-pdf/renderer, built
on the server when Send invoice is pressed. Payment: Payoneer and bank transfer (Hadi, 2026-12-08); the details come
from `.env.local` until Hadi supplies them; Send invoice refuses while none are set.

## Global Constraints

- CLAUDE.md: `requireAdmin` in every admin action and route, Zod on every input, `withErrorHandling`, one short
  transaction per multi-table write with no network call inside, cursor pagination, money in integer cents, no
  customer data in logs, files under 300 lines, no comments, additive migrations only.
- Works at 320 px and by keyboard; buyer photos only through signed private links.

## Rulings

- Status moves allowed: one step forward, one step back (to undo a mistake), or Cancelled from any open status.
  Delivered and Cancelled are final. Cost if wrong: Hadi asks for another move; one map to change.
- A status change states the status it expects to move from; if someone else moved the order first the change is
  refused with "reload" instead of overwriting.
- Send invoice works on New or Quoted orders; it saves the final price and shipping, creates invoice
  `<order number>-<n>`, and moves New to Quoted. Re-sending creates the next invoice number. The PDF is built
  before the database write and emailed after it; an email failure leaves the invoice saved and says "Send again".
- Marking Paid stamps `paid_at` on the latest invoice in the same transaction.

## Review Focus

1. Two tabs changing the same order: the second change is refused, never silently applied.
2. Send invoice with no payment details, a zero price or an email failure.
3. Notes, names and addresses with HTML or very long text in the PDF and the admin screen.
4. Order list paging when two orders share the same created time.
5. Admin screens at 320 px: tables become cards; buttons stay reachable.

## Tasks

1. Status rules (`order-status.ts`): labels, `allowedMoves`. Unit tests.
2. Admin order repository: list with status filter and cursor, detail, `changeStatus` (guarded, history, paid
   stamp), `recordInvoice`. Integration tests.
3. Invoice document: `invoiceData` (lines, totals, payment block) and `renderInvoicePdf`. Unit tests.
4. Email attachments in `sendEmail`; admin order service (moves, invoice flow, payment config). Unit tests.
5. Admin UI: /admin/orders list, /admin/orders/[id] detail, actions, PDF preview route; guard tests; e2e on
   desktop and phone.
6. Verify, docs, deliver.
