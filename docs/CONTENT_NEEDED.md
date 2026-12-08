# Content and settings needed from Hadi

The site never invents facts about prices, delivery, policies or reviews. These items are waiting for you. Tick them
as you send or enter them.

## Settings (in `.env.local`, then restart `pnpm dev`)

- [ ] **Invoice payment details** (M5): `INVOICE_PAYONEER_EMAIL`, and/or `INVOICE_BANK_NAME`,
      `INVOICE_BANK_ACCOUNT_TITLE`, `INVOICE_BANK_IBAN` (optional `INVOICE_BANK_SWIFT`). Until then Send invoice is
      switched off.
- [ ] **Verified sending domain in Resend** and `EMAIL_FROM="HadiArts Gallery <hello@your-domain>"`. Until then
      buyer emails only reach your own Resend address.

## Entered by you in the studio (/admin)

- [ ] **Prices** (/admin/prices): base price per size, extra figure, background change, rush.
- [ ] **DHL shipping** (/admin/shipping): zones of countries and, per zone, the range per package (tube or crate) and
      maximum size, from your DHL quotes. M6 closes when the estimate matches your quotes for 6 test countries:
      tell me which 6 (for example US, UK, Canada, Australia, UAE, Germany).

## Text and photos to send me (for M6 part B)

- [x] **Delivery times**: how long a painting takes (by size if it differs), drying time, and DHL days to your main
      countries. Used on /pricing and the FAQ.
- [x] **About page**: a photo of you, your story in a few paragraphs, your training, 2 to 4 studio photos, and
      (optional) a short video of you painting.
- [ ] **Reviews** (coming as a PDF of Fiverr reviews with images): real reviews from buyers who agree to be shown: first name, country, the review text, and which
      painting (photo optional).
- [x] **FAQ answers**: what photos work, how many revisions you allow, refunds, customs and duties, framing, and any
      other question buyers ask you often.
- [x] **Policies**: your rules for refunds and revisions (when a refund is possible, how many revision rounds,
      cancellation after the sketch), shipping (who pays duties, damage in transit), and the business name and
      address for the terms and privacy pages. I write the pages from your rules; you approve the wording.
- [x] **Contact**: the public email address to show (if not your Gmail) and how quickly you usually reply.

## Still open after part B

- [ ] DHL transit days to your main countries (only drying time is shown now).
- [ ] Your story and training for the About page (it has a short intro only).
- [ ] Customs and duties: who pays. Framing: offered or not. What photos work best.
- [ ] Business name and address for the terms page, if you want them shown.
- [ ] How quickly you usually reply (Contact page shows no reply time).
