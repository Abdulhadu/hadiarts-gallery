"use client";

export function GalleryHelp({ onClose }: { onClose: () => void }) {
  return (
    <section
      aria-labelledby="help-title"
      onPointerDown={(e) => e.stopPropagation()}
      className="bg-charcoal/85 text-canvas absolute top-1/2 left-1/2 z-20 w-[min(22rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 p-5 backdrop-blur-sm"
    >
      <h2 id="help-title" className="font-display text-2xl">
        How to walk
      </h2>
      <ul className="text-canvas/85 mt-3 space-y-2 text-sm leading-relaxed">
        <li className="pointer-coarse:hidden">
          Walk with <kbd className="gallery-key">W</kbd> <kbd className="gallery-key">A</kbd>{" "}
          <kbd className="gallery-key">S</kbd> <kbd className="gallery-key">D</kbd> or the arrow keys.
        </li>
        <li className="pointer-coarse:hidden">Hold the mouse button and drag to look around.</li>
        <li className="pointer-coarse:hidden">Click a painting to see its details.</li>
        <li className="pointer-coarse:hidden">
          Press <kbd className="gallery-key">Esc</kbd> to leave the full view.
        </li>
        <li className="hidden pointer-coarse:list-item">Push the round stick at the bottom to walk.</li>
        <li className="hidden pointer-coarse:list-item">Drag anywhere else to look around.</li>
        <li className="hidden pointer-coarse:list-item">Tap a painting to see its details.</li>
        <li>Use the arrows to visit the paintings one by one.</li>
      </ul>
      <button type="button" onClick={onClose} className="bg-canvas text-charcoal mt-5 px-5 py-2.5 text-sm font-medium">
        Start walking
      </button>
    </section>
  );
}
