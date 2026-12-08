"use client";

import Link from "next/link";
import type { Placement } from "@/modules/gallery3d/layout";

export function PaintingPanel({ painting, onClose }: { painting: Placement; onClose: () => void }) {
  return (
    <div
      role="dialog"
      aria-modal="false"
      aria-labelledby="panel-title"
      onPointerDown={(e) => e.stopPropagation()}
      className="bg-canvas absolute inset-x-3 bottom-3 z-10 max-w-sm p-5 shadow-lg sm:inset-x-auto sm:right-4 sm:bottom-4"
    >
      <h2 id="panel-title" className="font-display pr-8 text-2xl">
        {painting.title}
      </h2>
      <p className="text-graphite mt-1 text-sm">{painting.label}</p>
      {!painting.sizeKnown ? <p className="text-graphite text-sm">Shown at an approximate size.</p> : null}
      <p className="mt-3">{painting.price}</p>
      <Link href={painting.href} className="bg-sienna mt-4 inline-block px-5 py-3 text-sm font-medium text-white">
        View painting
      </Link>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close painting details"
        className="absolute top-3 right-3 grid size-9 place-items-center text-xl"
      >
        ×
      </button>
    </div>
  );
}
