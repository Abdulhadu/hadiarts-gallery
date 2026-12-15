# HadiArts Gallery: project plan

Mirrors the milestones in the Claude Doc "HadiArts Gallery - Website Plan" (https://claude.ai/artifact/LKpd5ueXB67MGHDdTNWmW3). Detail and test guides live in `docs/milestones/`.

| Milestone                                                      | Week         | Status                                                             |
| -------------------------------------------------------------- | ------------ | ------------------------------------------------------------------ |
| [M0 · Accounts and content](milestones/M0.md)                  | Week 1       | In progress                                                        |
| [M1 · Project skeleton and pipeline](milestones/M1.md)         | Week 1       | Code complete, waiting for the first push                          |
| [M2 · Design system and home page](milestones/M2.md)           | Week 2       | Built and verified locally, closes with M1's first green pipeline  |
| [M3 · Database, admin and content](milestones/M3.md)           | Weeks 2 to 3 | In progress                                                        |
| [M4 · Gallery pages](milestones/M4.md)                         | Weeks 3 to 4 | Built and tested; slow-4G Lighthouse passed (M8), live check in M9 |
| [M5 · Commission flow](milestones/M5.md)                       | Weeks 4 to 5 | Built and tested; closes after Hadi's live test                    |
| [M6 · Pricing, shipping and the other pages](milestones/M6.md) | Weeks 5 to 6 | Built and tested; home reviews live from Fiverr export             |
| [M7 · 3D virtual gallery](milestones/M7.md)                    | Weeks 6 to 7 | Built and tested; 30 fps phone check by Hadi                       |
| [M8 · SEO, speed and testing](milestones/M8.md)                | Week 7       | Built and tested locally; CI and live check in M9                  |
| [M9 · Launch](milestones/M9.md)                                | Week 8       | Live on Netlify; forms wait for the Turnstile hostname             |

## Where we stand (2026-12-08)

Code is ahead of the plan; setup is behind it. Weeks 1 and 2 of code (M1, M2) and half of M3 are written and
tested, but nothing is on GitHub, Vercel or Neon yet, so no milestone can be closed under the definition of done
(merged with a green pipeline).

| Milestone                 | Code                                                                       | What closes it                                                                          |
| ------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| M0 Accounts and content   | Accounts done                                                              | Photos, About, policies, DHL quotes from Hadi                                           |
| M1 Skeleton and pipeline  | All written, passing locally                                               | Push to GitHub, first green CI and preview                                              |
| M2 Design system and home | All written, passing locally                                               | M1's first green pipeline                                                               |
| M3 Database and admin     | 11 of 14 tasks: paintings, photos and price list admin done                | Remaining admin screens, content entered                                                |
| M4 Gallery pages          | Built: gallery, viewer with zoom, room preview, before-and-after, related  | 4G load time on the live site (M9)                                                      |
| M5 Commission flow        | Built: form, private photos, orders screen, statuses, invoice PDF          | Live test with payment details and Resend domain                                        |
| M6 Pricing and pages      | Part A: shipping rates, calculator, /pricing, /contact                     | Part B: About, FAQ, Policies, drying time, email, category photos; Reviews wait for PDF |
| M7 3D gallery             | Walk-through, realistic rooms, map, admin order, sharp photos, instancing  | Hadi: check 30 fps on a mid-range Android with ?fps=1                                   |
| M8 SEO and testing        | SEO, sitemap, markup, analytics, axe on every page, Lighthouse 95+ mobile  | Run Lighthouse in GitHub CI and on the live site; a person's screen-reader check        |
| M9 Launch                 | Netlify config, deploy workflow, launch check, security fixes, rate limits | GitHub repo, Netlify settings and token from Hadi; first live deploy and retest         |

Tests today: 437 automated tests (database tests included) and 213 browser tests, all passing. Lighthouse mobile 95 to 99 on every page.

## Blockers

1. Neon is connected (staging). Run `pnpm db:migrate` once to create the tables, then `pnpm test` should show
   73 passed and nothing skipped.
2. Turnstile does not yet allow `hadiarts-gallery.netlify.app`, so the contact and order forms cannot be sent on
   the live site.
3. Content for M0 (photos, texts, DHL quotes); the full list is in `docs/CONTENT_NEEDED.md`. Blocks: M3 content entry, M6 part B and its done-when check.
4. Resend's test sender only delivers to the Resend account owner's address until a domain is verified in Resend.

Rate limiting is built into the database (M9), so Upstash is no longer needed.

## Next

Hadi uploads his paintings through /admin (M3 manual guide). Then the remaining M3 admin screens, or M4 gallery
pages if the content is ready first. Website images (hero, about) will be requested from Hadi when those pages are built.

## Change log

| Date       | Change                                                                                                                                                                                                                                                                                                                                               |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-15 | Custom size on the order form: typed in inches or cm, priced from the size table (+$10 within 12 × 16, 30 × 40 price up to 36 × 48, larger is quoted), and a "See it on your wall" preview with a sofa at true scale where buyers type, draw or pick A4 to A0 and the canvas sizes                                                                   |
| 2026-12-15 | 3D gallery loads what you look at: every painting gets a small preview at once, the paintings in view load first (up to 32 on computers, 16 on phones), at most 6 downloads at a time; Netlify badge hidden with CSS                                                                                                                                 |
| 2026-12-15 | 3D gallery: opens in full view (Esc or Exit to leave, browser full screen on first touch), how-to-walk card, joystick centred on phones with round previous and next buttons, compact details bar on phones, texture budget (12 nearest on phones, 24 on computers, smaller sizes on phones) and automatic recovery if the browser drops the 3D view |
| 2026-12-14 | Pages polish: reviews wall without a browser scroll bar (gold progress line, counter, drag), blurred instant previews behind every painting image, About page with photo collage and Four favourites, redesigned FAQ, shipping, refunds, privacy and terms pages, home FAQ on a dark band                                                            |
| 2026-12-14 | Portraits batch: 21 portraits published (Woman in a Purple Saree with the reference photo beside it as a second photo); sunflower portrait in the hero is now its listing; Fiverr review photos shown again for the 3 published portraits                                                                                                            |
| 2026-12-14 | Home refresh: hero cycles 14 chosen paintings in their own shapes, turning category ring, mixed wall with Show more, FAQ accordion, Fiverr reviews wall (48 of 4+ stars, average of all 53)                                                                                                                                                          |
| 2026-12-14 | Nature batch: 52 paintings published, 4 held as drafts (IP or consent questions), 8 earlier duplicate listings archived via retire.json                                                                                                                                                                                                              |
| 2026-12-14 | New Calligraphy category (menu, page, sitemap, 3D room; migration 0007) with 13 Arabic calligraphy paintings: 11 oil, 2 textured medium                                                                                                                                                                                                              |
| 2026-12-14 | Abstract batch: 33 paintings published through the new Import paintings workflow (oil on canvas, made to order, price on request); triptych imported as one painting with 4 photos                                                                                                                                                                   |
| 2026-12-14 | M9 live: https://hadiarts-gallery.netlify.app deployed from GitHub Actions after green CI; fixed 502s (pdfkit fonts not shipped); 3D page renders only on change; daily live check                                                                                                                                                                   |
| 2026-12-12 | M9: hosting moved to Netlify Free (Vercel Hobby is non-commercial); deploy only after CI passes on main, then live checks; launch check; React RSC flaw and PostCSS fixed; database rate limits; raw sign-in endpoint closed; Umami replaces Vercel analytics                                                                                        |
| 2026-12-12 | M8: titles, canonical, sharing images, icon, sitemap, robots, schema markup; Vercel Web Analytics events without personal data; axe scans of every page; keyboard-only order test; WCAG contrast fixes (deeper sienna); Lighthouse CI at 90+ mobile                                                                                                  |
| 2026-12-12 | M7 part B: /admin/gallery to order rooms and choose the featured wall (versioned layouts), room map with tap-to-walk through doorways, 2048 px photos up close, instanced frames and lamps, ?fps=1 readout, benches off the walkway                                                                                                                  |
| 2026-12-09 | M7 lighting tune: softer picture lights (glare test), matte paintings, dark green and light rooms alternating, photos trimmed to the frame shape instead of stretched                                                                                                                                                                                |
| 2026-12-09 | M7 realism: plaster walls, oak floor, trims, benches, brass picture lights with real spotlights on the nearest 6, frame finishes, tone mapping; photos load near and unload far, sharpness adapts; fixed paintings showing blank                                                                                                                     |
| 2026-12-08 | M7 part A: /virtual-gallery walk-through (three.js, loaded only there), rooms per category at true size, walls and doorways, desktop and touch controls, painting panel, next/previous tour, no-WebGL fallback, painting list                                                                                                                        |
| 2026-12-08 | M6 part A: DHL zones and rates in the studio, shipping calculator on /pricing and in the order form, price table by size and figures, /contact with Turnstile; content list in docs/CONTENT_NEEDED.md                                                                                                                                                |
| 2026-12-08 | M6 part B: About with Hadi's photos, FAQ, shipping/refunds/privacy/terms pages from Hadi's rules, drying time on /pricing, email on /contact, real paintings on home category tiles                                                                                                                                                                  |
| 2026-12-08 | M5 part 2: orders screen with filters and paging, guarded status changes with history, WhatsApp chat per order, Send invoice with PDF (Payoneer and bank details from settings); migration 0005                                                                                                                                                      |
| 2026-12-08 | M5 part 1: 5-step commission form with private photo uploads and Turnstile, orders saved in one transaction (idempotent, HA-year-number), buyer and Hadi emails, admin price list; migrations 0003 and 0004                                                                                                                                          |
| 2026-12-07 | Fixed: empty pages when migration 0002 was not applied (queries now work either way; `pnpm dev` warns about pending migrations; error logs show the database reason without query values). Room preview redrawn with a real sofa, lamp, plant and floor                                                                                              |
| 2026-12-07 | M4 finished: full-screen viewer with zoom, room preview at true scale, before-and-after slider, 4 related paintings, client photo kind in admin; migration 0002                                                                                                                                                                                      |
| 2026-12-07 | Framed paintings (gold, black lacquer, walnut) on home, gallery and painting pages; full-screen phone menu; mobile layout fixes                                                                                                                                                                                                                      |
| 2026-12-07 | M4 part 1: public gallery, category pages and painting page; hidden categories never public; studio changes refresh public pages                                                                                                                                                                                                                     |
| 2026-12-07 | Listings written for Hadi's first 9 paintings; `pnpm import:paintings` adds them with photos (category and size from file names)                                                                                                                                                                                                                     |
| 2026-12-07 | Fixed: photo picker did nothing under `pnpm dev` (CSP blocked eval in development); regression tests added                                                                                                                                                                                                                                           |
| 2026-12-06 | M3: admin paintings and photos (signed Cloudinary upload, real shapes), home page from the database; review fixes                                                                                                                                                                                                                                    |
| 2026-12-06 | Neon connected; fixed `db:migrate` not reading `.env.local` and the Neon WebSocket failing under jsdom in tests                                                                                                                                                                                                                                      |
| 2026-12-06 | Neon setup instructions fixed (`checkout staging --create`, `.env`); review items carried into M4 and M9; status page                                                                                                                                                                                                                                |
| 2026-12-06 | M3: catalog read and write services, admin sign-in with magic link and /admin guard; README quick start; `pnpm check`                                                                                                                                                                                                                                |
| 2026-12-06 | Full Resend key added; rate limiting (Upstash) deferred; pnpm 12 build approval fixed (`allowBuilds`)                                                                                                                                                                                                                                                |
| 2026-12-06 | M1 code, M2 design system and home page, M3 schema, migrations and product type registry built and verified locally                                                                                                                                                                                                                                  |
