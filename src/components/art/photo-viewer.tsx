"use client";

import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from "react";
import { createPortal } from "react-dom";
import { clampPan, clampZoom, nextZoom, step, type Point } from "@/modules/catalog/viewer";

export type ViewerPhoto = { full: string; alt: string; width: number; height: number };

type Props = { photos: ViewerPhoto[]; index: number | null; onClose: () => void; onIndex: (index: number) => void };

const ORIGIN: Point = { x: 0, y: 0 };

export function PhotoViewer({ photos, index, onClose, onIndex }: Props) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<Point>(ORIGIN);
  const [dragging, setDragging] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const pointers = useRef(new Map<number, Point>());
  const gesture = useRef<{ distance: number; zoom: number; start: Point; pan: Point } | null>(null);
  const open = index !== null && photos[index] !== undefined;
  const count = photos.length;

  const box = useCallback(() => {
    const rect = stage.current?.getBoundingClientRect();
    return { width: rect?.width ?? 0, height: rect?.height ?? 0 };
  }, []);

  const applyZoom = useCallback(
    (value: number) => {
      const z = clampZoom(value);
      setZoom(z);
      setPan((p) => clampPan(p, z, box()));
    },
    [box],
  );

  const go = useCallback(
    (delta: number) => {
      if (index === null || count < 2) return;
      onIndex(step(index, delta, count));
      setZoom(1);
      setPan(ORIGIN);
    },
    [index, count, onIndex],
  );

  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement as HTMLElement | null;
    document.body.style.overflow = "hidden";
    closeButton.current?.focus();
    return () => {
      document.body.style.overflow = "";
      previous?.focus();
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      else if (event.key === "ArrowRight") go(1);
      else if (event.key === "ArrowLeft") go(-1);
      else if (event.key === "+" || event.key === "=") applyZoom(nextZoom(zoomRef.current, "in"));
      else if (event.key === "-") applyZoom(nextZoom(zoomRef.current, "out"));
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose, go, applyZoom]);

  useEffect(() => {
    setZoom(1);
    setPan(ORIGIN);
  }, [index]);

  if (!open) return null;
  const photo = photos[index]!;

  function onPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const points = [...pointers.current.values()];
    const distance = points.length === 2 ? Math.hypot(points[0]!.x - points[1]!.x, points[0]!.y - points[1]!.y) : 0;
    gesture.current = { distance, zoom, start: { x: event.clientX, y: event.clientY }, pan };
    setDragging(true);
  }

  function onPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(event.pointerId) || !gesture.current) return;
    pointers.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const points = [...pointers.current.values()];
    const g = gesture.current;
    if (points.length === 2 && g.distance > 0) {
      const distance = Math.hypot(points[0]!.x - points[1]!.x, points[0]!.y - points[1]!.y);
      applyZoom((g.zoom * distance) / g.distance);
    } else if (points.length === 1 && zoom > 1) {
      setPan(clampPan({ x: g.pan.x + event.clientX - g.start.x, y: g.pan.y + event.clientY - g.start.y }, zoom, box()));
    }
  }

  function onPointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    pointers.current.delete(event.pointerId);
    if (pointers.current.size === 0) {
      gesture.current = null;
      setDragging(false);
    } else {
      const [rest] = [...pointers.current.values()];
      gesture.current = { distance: 0, zoom, start: rest!, pan };
    }
  }

  const control =
    "flex h-11 min-w-11 items-center justify-center rounded-full bg-white/10 px-3 text-sm text-white hover:bg-white/20 disabled:opacity-35";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Photo ${index + 1} of ${count}: ${photo.alt}`}
      className="fixed inset-0 z-[70] flex flex-col bg-[#14110f]"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3 text-white">
        <p className="text-sm" aria-live="polite">
          {index + 1} of {count}
        </p>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label="Zoom out"
            disabled={zoom <= 1}
            onClick={() => applyZoom(nextZoom(zoom, "out"))}
            className={control}
          >
            −
          </button>
          <span className="w-12 text-center text-sm tabular-nums" data-testid="zoom-level">
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            aria-label="Zoom in"
            disabled={zoom >= 4}
            onClick={() => applyZoom(nextZoom(zoom, "in"))}
            className={control}
          >
            +
          </button>
          <button
            ref={closeButton}
            type="button"
            aria-label="Close photo"
            onClick={onClose}
            className={`${control} ml-2`}
          >
            ✕ <span className="ml-1 hidden sm:inline">Close</span>
          </button>
        </div>
      </div>

      <div
        ref={stage}
        className="relative flex-1 touch-none overflow-hidden select-none"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onDoubleClick={() => applyZoom(nextZoom(zoom, "toggle"))}
        onWheel={(event) => applyZoom(nextZoom(zoom, event.deltaY < 0 ? "in" : "out"))}
        style={{ cursor: zoom > 1 ? (dragging ? "grabbing" : "grab") : "zoom-in" }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={photo.full}
          src={photo.full}
          alt={photo.alt}
          width={photo.width}
          height={photo.height}
          draggable={false}
          data-testid="viewer-image"
          className={`absolute inset-0 m-auto max-h-full max-w-full object-contain ${dragging ? "" : "transition-transform duration-[400ms] ease-out motion-reduce:transition-none"}`}
          style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
        />
      </div>

      {count > 1 ? (
        <div className="flex items-center justify-center gap-4 py-3">
          <button type="button" onClick={() => go(-1)} className={control}>
            ← Previous
          </button>
          <button type="button" onClick={() => go(1)} className={control}>
            Next →
          </button>
        </div>
      ) : null}
      <p className="pb-3 text-center text-xs text-white/60">Pinch, scroll or double-tap to zoom. Drag to move.</p>
    </div>,
    document.body,
  );
}
