# M7 part A: 3D gallery walk-through, implementation plan

**Goal:** /virtual-gallery lets a visitor walk a lobby (featured wall) and one wing per category with every published painting hung at true size, and open any painting.

**Architecture:** Pure layout generator and collision maths in `src/modules/gallery3d/` (unit tested). A server loader gathers published paintings (paged, capped at 300) and the saved layout order. The page renders an accessible painting list and tour buttons in the DOM; the WebGL scene (three + @react-three/fiber) is loaded with `next/dynamic` and `ssr:false` only on this page. No WebGL means the 2D gallery list is shown instead.

**Spec:** docs/milestones/M7.md

## Global constraints

- 3D code only on /virtual-gallery (bundle checked in build output).
- Units: metres in the scene, cm in product attributes. Missing size: 60 cm tall at image ratio, marked "size not given".
- Paintings never overlap and stay inside their wall; door gaps are walkable; walls are not.
- Files under 300 lines; no comments; no invented content.

## Tasks

1. `layout.ts`: `buildGallery(input) → Gallery` (rooms, walls, placements, tour order). Tests: true size, no overlap, fits wall, wing grows with paintings, featured in the lobby only, empty categories skipped, oversized capped, deterministic.
2. `collision.ts`: `moveWithCollisions(pos, delta, walls, radius)`, `viewpointFor(placement)`. Tests: blocked by wall, slides along it, passes doorway, viewpoint faces painting.
3. `load-gallery-3d.ts` + `catalogService.listAllPaintings()`: pages through listPublished; orders by the published gallery layout when one exists. Tests: paging, cap, layout order, unknown ids ignored.
4. Page, scene, controls (WASD/arrows + mouse drag; touch joystick + drag), painting panel, next/previous tour, WebGL fallback. E2E: canvas or fallback renders, tour opens a painting panel with a link, 320/390 px no overflow, other pages do not load three.

## Review focus

- No published paintings: page still renders with a message and a link to the 2D gallery.
- A painting wider than any wall is scaled down, not dropped.
- Touch: dragging the look area must not scroll the page.
- Tab/keyboard users can reach every painting through the list without WebGL.
- Many paintings (300) must still produce a valid layout.
