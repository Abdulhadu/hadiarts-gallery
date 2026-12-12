# M8: SEO, speed and testing, implementation plan

**Goal:** Every public page has a title, description, canonical address, sharing image and fitting schema markup;
sitemap and robots exist; key actions send analytics events without personal data; every public page passes an axe
accessibility scan and Lighthouse mobile 90+ in CI; the order form can be completed with the keyboard alone.

**Spec:** docs/milestones/M8.md

## Global constraints

- No invented facts in schema markup: only name, url, email, prices and sizes already on the site. No address, no ratings.
- JSON-LD is escaped so `<` in a title cannot break out of the script tag.
- Analytics: Vercel Web Analytics (no cookies). Events carry no names, emails, phone numbers or messages.
- /admin and /api are disallowed in robots.txt and marked noindex.

## Tasks

1. `src/modules/seo/*` pure builders + `JsonLd` component. Unit tests for each builder and escaping.
2. sitemap.ts, robots.ts, default opengraph image, canonical on every page, painting OG image from Cloudinary.
   E2E: robots, sitemap lists a published painting, painting page has canonical, og:image and valid JSON-LD.
3. `src/lib/analytics.ts` typed `track()`; events: commission_started, commission_sent, contact_sent,
   whatsapp_clicked, shipping_estimated, virtual_gallery_opened, painting_opened_3d. Privacy page updated.
4. axe scan (desktop + mobile) of every public page; keyboard-only order form test.
5. lighthouserc.json + CI step; measure locally and fix pages under 90.

## Review focus

- A painting title with quotes or `</script>` must not break JSON-LD.
- Unpublished paintings must not appear in the sitemap.
- Analytics props must never include text the visitor typed.
- Lighthouse on /virtual-gallery: three.js must not count against first load.
- Focus must stay visible and in order through all five commission steps.
