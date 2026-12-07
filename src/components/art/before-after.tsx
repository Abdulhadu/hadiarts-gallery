"use client";

import { useId, useState } from "react";

type Side = { src: string; srcSet: string; alt: string; width: number; height: number };

export function BeforeAfter({ before, after, title }: { before: Side; after: Side; title: string }) {
  const [split, setSplit] = useState(50);
  const id = useId();
  return (
    <figure className="w-full">
      <div
        data-testid="before-after"
        className="has-[input:focus-visible]:outline-sienna relative w-full overflow-hidden select-none has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-4"
        style={{ aspectRatio: `${after.width} / ${after.height}` }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          {...after}
          alt={after.alt}
          sizes="(min-width: 768px) 40vw, 90vw"
          loading="lazy"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div
          className="absolute inset-0"
          style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}
          data-testid="before-layer"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            {...before}
            alt={before.alt}
            sizes="(min-width: 768px) 40vw, 90vw"
            loading="lazy"
            className="h-full w-full object-cover"
          />
        </div>
        <div
          aria-hidden
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow"
          style={{ left: `${split}%` }}
        >
          <span className="text-charcoal absolute top-1/2 left-1/2 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-sm shadow-md">
            ⇆
          </span>
        </div>
        <span className="bg-charcoal/70 absolute top-3 left-3 px-2 py-1 text-xs text-white">Photo</span>
        <span className="bg-charcoal/70 absolute top-3 right-3 px-2 py-1 text-xs text-white">Painting</span>
        <label htmlFor={id} className="sr-only">
          Compare the client photo with the finished painting of {title}
        </label>
        <input
          id={id}
          type="range"
          min={0}
          max={100}
          value={split}
          onChange={(event) => setSplit(Number(event.target.value))}
          className="absolute inset-0 h-full w-full cursor-ew-resize opacity-0"
        />
      </div>
      <figcaption className="text-graphite mt-3 text-sm">
        Drag the handle to compare the photo with the painting.
      </figcaption>
    </figure>
  );
}
