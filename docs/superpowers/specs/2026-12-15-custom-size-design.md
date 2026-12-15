# Custom size with wall preview: design

## Why

Buyers often cannot judge a canvas size from numbers. A custom size, priced from Hadi's own size table, plus a
wall preview at real scale next to a sofa, lets them pick a size they can picture and order it in one go.

## Goals

- A sixth size option, "Custom size", on the Size step of the commission form.
- Three ways to set it: type width and height (in or cm), draw a rectangle on the wall, or pick a ready size
  (A4, A3, A2, A1, A0 and the five canvas sizes).
- A wall preview: floor to ceiling scale (9 ft default, 7 to 14 ft), an 84 in three-seat sofa, an empty stretched
  canvas at true scale, live dimension labels. Laptop: the modal covers most of the screen with tools floating on the
  right. Phone: full screen scene with a top bar and a bottom sheet.
- The price is worked out on the server with the same pure function the browser uses for the preview.

## Non-goals

- Uploading a photo of the buyer's own wall.
- New admin settings. The custom price comes from the admin size prices.

## Pricing (approved by Hadi)

- Smallest custom size: short side 8 in, long side 10 in.
- A size fits a standard size when both sides fit, either way round.
- Price = the price of the smallest active standard size it fits in.
- A custom size that fits 12 x 16 costs the 12 x 16 price plus $10 (now $110).
- Larger than 30 x 40 but within 36 x 48: the 30 x 40 price.
- Larger than 36 x 48: no price; "Hadi will confirm the price".
- Extra figures, background change and rush use the matched size's admin prices.

## Approaches

1. Hand-built SVG scene and pointer events (chosen): no new library, small bundle, works with mouse and touch.
2. A canvas library such as Konva: ready drag handles, about 150 KB more on the page and a risk to Lighthouse 90+.
3. Photo of the buyer's wall: out of scope for now.

## Builder calls (Claude's)

- Custom width and height are stored in the order's existing `selections` JSON (`customWidthIn`,
  `customHeightIn`), so no migration is needed.
- A custom size that equals a standard size exactly takes that standard price (no $10).
- The modal is loaded on demand, so the commission page does not carry its code until it is opened.
- Inputs accept 1 decimal; drawing snaps to 0.5 in; the largest accepted side is 120 in.
