# Pages polish: reviews scroller, image placeholders, About, policy and FAQ pages

Approved by Hadi on 14 December 2026.

## Goals

1. Reviews wall: no native scroll bar on any screen; a thin gold progress line and a "n / total" counter beside the
   arrows; mouse drag on desktop, swipe on touch; no empty band under the cards. Text-only reviews get a paper card
   with a large quotation mark in the photo's place so the wall stays even.
2. Every painting image on the site shows its tiny blurred Cloudinary preview (`w_32,e_blur`) and a warm tone at
   once, then the full image.
3. About page: one large photo of Hadi at the easel over a painted block, the existing text (plus calligraphy), and
   "Four favourites": Portrait with a Sunflower, Allah on Golden Parchment, Path under the Great Tree, Crimson Carpet
   Study, as tilted frames linking to their pages.
4. Policy pages (shipping, refunds, privacy, terms) and the FAQ page: coloured header band, "At a glance" figures
   taken word for word from the policy text, sticky "On this page" list on desktop, serif section headings with a gold
   rule. FAQ page as an accordion with links to the policy pages. Home FAQ on a dark band with gold plus marks.

## Non-goals

No new facts or claims in copy. No new dependencies. No three.js.

## Approaches

Blur preview as a CSS background image (chosen; no build-time fetch, works with ISR) vs inlined base64 (needs a
Cloudinary fetch per image at render) vs a flat colour only (shows nothing of the painting).
