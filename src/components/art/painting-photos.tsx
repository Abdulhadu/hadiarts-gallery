"use client";

import { useState } from "react";
import type { FrameStyle, ResponsiveImage } from "@/modules/catalog/display";
import { FramedArtwork } from "./framed-artwork";
import { PhotoViewer, type ViewerPhoto } from "./photo-viewer";

type Photo = { image: ResponsiveImage; full: string };

export function PaintingPhotos({ photos, frame }: { photos: Photo[]; frame: FrameStyle }) {
  const [open, setOpen] = useState<number | null>(null);
  const [main, ...rest] = photos;
  if (!main) {
    return <div className="bg-wall text-graphite flex aspect-[4/5] items-center justify-center">Photo coming soon</div>;
  }
  const viewer: ViewerPhoto[] = photos.map((p) => ({
    full: p.full,
    alt: p.image.alt,
    width: p.image.width,
    height: p.image.height,
  }));

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen(0)}
        aria-label={`Open full screen: ${main.image.alt}`}
        className="mx-auto block w-fit max-w-full cursor-zoom-in"
      >
        <FramedArtwork frame={frame} size="feature">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            {...main.image}
            alt={main.image.alt}
            sizes="(min-width: 1024px) 55vw, 90vw"
            fetchPriority="high"
            className="max-h-[72svh] !w-auto max-w-full"
          />
        </FramedArtwork>
      </button>
      {rest.length ? (
        <ul className="mt-6 flex flex-wrap gap-3">
          {rest.map((photo, i) => (
            <li key={photo.full}>
              <button
                type="button"
                onClick={() => setOpen(i + 1)}
                aria-label={`Open full screen: ${photo.image.alt}`}
                className="border-charcoal/10 hover:border-sienna block border p-1"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  {...photo.image}
                  alt={photo.image.alt}
                  sizes="120px"
                  loading="lazy"
                  className="h-24 w-auto object-contain sm:h-28"
                />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <p className="text-graphite mt-3 text-sm">Tap a photo to see it full screen and zoom in on the brushwork.</p>
      <PhotoViewer photos={viewer} index={open} onClose={() => setOpen(null)} onIndex={setOpen} />
    </div>
  );
}
