"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type CSSProperties } from "react";
import type { HeroSlide } from "@/modules/catalog/hero-selection";

const INTERVAL_MS = 6000;

function prefersReducedMotion(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function SlideImage({ slide, state, eager }: { slide: HeroSlide; state: "on" | "off"; eager: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={slide.image.src}
      srcSet={slide.image.srcSet}
      sizes="(min-width: 1024px) 34rem, 90vw"
      width={slide.image.width}
      height={slide.image.height}
      alt={state === "on" ? slide.image.alt : ""}
      aria-hidden={state === "off" || undefined}
      fetchPriority={eager ? "high" : "auto"}
      decoding="async"
      style={slide.image.style}
      className="hero-slide"
      data-state={state}
    />
  );
}

export function HeroRotator({ slides }: { slides: readonly HeroSlide[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = slides.length;
  const go = useCallback((step: number) => setIndex((i) => (i + step + count) % count), [count]);

  useEffect(() => {
    if (count < 2 || paused || prefersReducedMotion()) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") go(1);
    }, INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [count, paused, go, index]);

  const current = slides[index];
  if (!current) return null;
  const nearby = new Set([index, (index + 1) % count, (index - 1 + count) % count]);
  const ratio = current.image.width / current.image.height;

  return (
    <figure
      className="hang order-1 w-full lg:order-2"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="hero-stage">
        <div className="hero-frame" style={{ "--r": ratio } as CSSProperties}>
          {slides.map((slide, i) =>
            nearby.has(i) ? (
              <SlideImage key={slide.key} slide={slide} state={i === index ? "on" : "off"} eager={i === 0} />
            ) : null,
          )}
        </div>
      </div>
      <figcaption className="mt-6 flex items-end justify-between gap-6">
        <Link href={current.href} className="border-gold/60 group block border-l pl-4" aria-live="polite">
          <span className="font-display text-canvas group-hover:text-gold block text-xl transition-colors">
            {current.title}
          </span>
          <span className="museum-label text-canvas/60 block">{current.label}</span>
        </Link>
        {count > 1 ? (
          <div className="text-canvas/70 flex shrink-0 items-center gap-1">
            <button type="button" onClick={() => go(-1)} className="hero-step" aria-label="Previous painting">
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="M10 3 5 8l5 5" />
              </svg>
            </button>
            <span className="w-14 text-center text-sm tabular-nums">
              {index + 1} / {count}
            </span>
            <button type="button" onClick={() => go(1)} className="hero-step" aria-label="Next painting">
              <svg viewBox="0 0 16 16" aria-hidden="true">
                <path d="m6 3 5 5-5 5" />
              </svg>
            </button>
          </div>
        ) : null}
      </figcaption>
    </figure>
  );
}
