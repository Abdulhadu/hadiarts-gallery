"use client";

import { useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";

function Arrow({ direction, onClick }: { direction: "left" | "right"; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="review-arrow"
      aria-label={direction === "left" ? "Earlier reviews" : "More reviews"}
    >
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path d={direction === "left" ? "M10 3 5 8l5 5" : "m6 3 5 5-5 5"} />
      </svg>
    </button>
  );
}

function useScrollProgress(list: React.RefObject<HTMLUListElement | null>) {
  const [state, setState] = useState({ progress: 0, current: 1, total: 0 });
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const update = () => {
      const max = el.scrollWidth - el.clientWidth;
      const progress = max > 0 ? el.scrollLeft / max : 1;
      const total = el.children.length;
      setState({ progress, current: Math.min(total, Math.round(progress * (total - 1)) + 1), total });
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      el.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [list]);
  return state;
}

export function ReviewsScroller({ children }: { children: ReactNode }) {
  const list = useRef<HTMLUListElement>(null);
  const drag = useRef<{ x: number; left: number } | null>(null);
  const { progress, current, total } = useScrollProgress(list);

  const move = (sign: number) => {
    const el = list.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: sign * el.clientWidth * 0.8, behavior: still ? "auto" : "smooth" });
  };

  const onDown = (event: PointerEvent<HTMLUListElement>) => {
    if (event.pointerType !== "mouse" || !list.current) return;
    drag.current = { x: event.clientX, left: list.current.scrollLeft };
    list.current.dataset.dragging = "true";
  };
  const onMove = (event: PointerEvent<HTMLUListElement>) => {
    if (!drag.current || !list.current) return;
    list.current.scrollLeft = drag.current.left - (event.clientX - drag.current.x);
  };
  const onUp = () => {
    drag.current = null;
    if (list.current) delete list.current.dataset.dragging;
  };

  return (
    <div className="mt-12">
      <ul
        ref={list}
        className="review-strip"
        tabIndex={0}
        aria-label="Reviews, scroll sideways for more"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerLeave={onUp}
      >
        {children}
      </ul>
      <div className="max-w-content mx-auto mt-6 flex items-center gap-6 px-5 md:px-8">
        <div className="review-track" aria-hidden="true">
          <span style={{ transform: `scaleX(${Math.max(0.04, progress)})` }} />
        </div>
        <span className="text-graphite shrink-0 text-sm tabular-nums" aria-live="polite">
          {current} / {total}
        </span>
        <div className="flex shrink-0 gap-2">
          <Arrow direction="left" onClick={() => move(-1)} />
          <Arrow direction="right" onClick={() => move(1)} />
        </div>
      </div>
    </div>
  );
}
