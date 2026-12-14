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
      className="bg-canvas/95 absolute inset-x-3 top-16 z-10 flex items-center gap-3 py-3 pr-12 pl-4 shadow-lg backdrop-blur-sm md:inset-x-auto md:top-auto md:right-4 md:bottom-28 md:block md:w-80 md:p-5"
    >
      <div className="min-w-0 flex-1">
        <h2 id="panel-title" className="font-display truncate text-lg leading-tight md:text-2xl md:whitespace-normal">
          {painting.title}
        </h2>
        <p className="text-graphite text-xs md:mt-1 md:text-sm">{painting.label}</p>
        <p className="text-xs md:hidden">{painting.price}</p>
        {!painting.sizeKnown ? (
          <p className="text-graphite hidden text-sm md:block">Shown at an approximate size.</p>
        ) : null}
        <p className="mt-3 hidden md:block">{painting.price}</p>
      </div>
      <Link
        href={painting.href}
        className="bg-sienna shrink-0 px-3 py-2 text-xs font-medium text-white md:mt-4 md:inline-block md:px-5 md:py-3 md:text-sm"
      >
        View painting
      </Link>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close painting details"
        className="absolute top-1/2 right-1 grid size-10 -translate-y-1/2 place-items-center text-xl md:top-2 md:right-2 md:translate-y-0"
      >
        ×
      </button>
    </div>
  );
}
