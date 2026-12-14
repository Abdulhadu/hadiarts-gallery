# Home page refresh: hero rotation, painting ring, mixed wall, FAQ, reviews

Approved by Hadi on 14 December 2026.

## Why

The home page still shows placeholder art in the hero, only the 2 featured paintings on "On the walls now", no
FAQ and no reviews. Hadi wants the page to sell from his real work and his real Fiverr reputation.

## Goals

1. Hero frame cycles through the 14 paintings Hadi chose (4 calligraphy, 5 nature, 1 portrait, 4 abstract). The
   frame takes each painting's true proportions and the change is a blur crossfade. The caption names the painting,
   medium and size and links to it.
2. "What I paint" becomes a slowly turning 3D ring of paintings from every category (after the Atelier Meridian
   shot on Dribbble), with the heading and the category links in its centre. Choosing a category turns its
   paintings to the front and dims the rest.
3. "On the walls now" mixes all categories: 12 paintings, "Show more" reveals 12 more, and a prominent button
   opens the full gallery.
4. The FAQ shows on the home page as an accordion, from the same list as /faq.
5. A reviews section built from Hadi's Fiverr export: reviews of 4 stars and up, name shown as the Fiverr username
   with the country, delivered painting photos framed on a scrolling wall with a museum label per review. The
   headline figures (count and average) come from all 53 reviews.

## Non-goals and anti-goals

- No three.js outside /virtual-gallery. The ring is CSS 3D.
- No invented review text, ratings, names or dates. French review shown as written.
- No review structured data (self-serving reviews are not eligible on Google).
- Nothing on the page may loop forever when the person prefers reduced motion.
- No layout shift: every image has its size.

## Approaches considered

- Ring: CSS 3D transforms (chosen, tiny, no new dependency) vs a three.js scene (rule forbids it outside its page)
  vs a flat marquee (not what the reference shows).
- Review data: a typed content file plus Cloudinary images uploaded by a GitHub workflow (chosen; the reviews are a
  fixed export, the sandbox cannot reach Fiverr or Cloudinary) vs the existing `reviews` table (integer rating,
  no image, needs an admin screen nobody asked for).
- Paintings for the ring and the wall: one query that ranks published paintings per category (featured first) and
  takes the top 6 of each (chosen) vs separate queries per section.

## Decided by Hadi

- Only 4+ star reviews on the page; count and average from all reviews; link to the Fiverr gig.
- Names as Fiverr username plus country.
- The five-part design as described.

## Left to the builder (my calls)

- The portrait in Hadi's hero set has no listing yet, so its caption links to /portraits and uses the existing
  home image `public/images/category-portraits.webp`.
- Hero changes every 6 seconds, pauses on hover and focus, and has previous and next controls. With reduced motion
  it does not auto-advance.
- The ring shows up to 24 paintings; on phones it uses a smaller radius and the category links sit below it.
- FAQ uses native `details` elements so it works without JavaScript.
