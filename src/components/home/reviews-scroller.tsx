"use client";

import { useRef, type ReactNode } from "react";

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

export function ReviewsScroller({ children }: { children: ReactNode }) {
  const list = useRef<HTMLUListElement>(null);
  const move = (sign: number) => {
    const el = list.current;
    if (!el) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: sign * el.clientWidth * 0.8, behavior: still ? "auto" : "smooth" });
  };
  return (
    <div className="mt-12">
      <ul ref={list} className="review-strip" tabIndex={0} aria-label="Reviews, scroll sideways for more">
        {children}
      </ul>
      <div className="max-w-content mx-auto mt-6 flex justify-end gap-2 px-5 md:px-8">
        <Arrow direction="left" onClick={() => move(-1)} />
        <Arrow direction="right" onClick={() => move(1)} />
      </div>
    </div>
  );
}
