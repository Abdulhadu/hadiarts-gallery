"use client";

import { useImperativeHandle, useMemo, useRef, useState, type Ref } from "react";
import type { Gallery } from "@/modules/gallery3d/layout";
import { mapShapes, toMap } from "@/modules/gallery3d/map";

const WIDTH = 148;

export type MapHandle = { move: (x: number, z: number, yaw: number) => void };

export function GalleryMap({
  gallery,
  room,
  onGo,
  ref,
  className = "top-3 right-3",
}: {
  gallery: Gallery;
  room: string;
  onGo: (roomId: string) => void;
  ref: Ref<MapHandle>;
  className?: string;
}) {
  const [open, setOpen] = useState(
    () => typeof window === "undefined" || !window.matchMedia("(pointer: coarse)").matches,
  );
  const marker = useRef<HTMLSpanElement>(null);
  const shapes = useMemo(() => mapShapes(gallery, WIDTH), [gallery]);

  useImperativeHandle(ref, () => ({
    move(x, z, yaw) {
      const el = marker.current;
      if (!el) return;
      const p = toMap({ x, z }, gallery, WIDTH);
      el.style.transform = `translate(${p.left - 6}px, ${p.top - 6}px) rotate(${-yaw}rad)`;
    },
  }));

  return (
    <div
      className={`absolute z-10 text-xs ${className}`}
      onPointerDown={(e) => e.stopPropagation()}
      data-testid="gallery-map"
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="bg-canvas/90 ml-auto block px-3 py-2"
      >
        {open ? "Hide map" : "Show map"}
      </button>
      {open ? (
        <nav aria-label="Rooms" className="bg-canvas/90 mt-1 p-2">
          <div className="relative" style={{ width: WIDTH, height: shapes.height }}>
            {shapes.rooms.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onGo(r.id)}
                aria-current={r.id === room ? "location" : undefined}
                aria-label={`Go to ${r.title}`}
                title={r.title}
                className={`absolute top-0 h-full border border-white/70 ${
                  r.tone === "dark" ? "bg-[#3a4640]" : "bg-[#e6ded0]"
                } ${r.id === room ? "outline-sienna outline-2" : ""}`}
                style={{ left: r.left, width: r.width }}
              />
            ))}
            {shapes.dots.map((d) => (
              <span
                key={d.id}
                aria-hidden="true"
                className="bg-sienna pointer-events-none absolute size-1.5 rounded-full"
                style={{ left: d.left - 3, top: d.top - 3 }}
              />
            ))}
            <span
              ref={marker}
              aria-hidden="true"
              data-testid="map-you"
              className="pointer-events-none absolute top-0 left-0 size-3"
              style={{ clipPath: "polygon(50% 0, 100% 100%, 50% 75%, 0 100%)", background: "#c2410c" }}
            />
          </div>
          <p className="text-graphite mt-1">Tap a room to walk there.</p>
        </nav>
      ) : null}
    </div>
  );
}
