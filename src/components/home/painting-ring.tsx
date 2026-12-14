"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { HomeWork } from "@/modules/catalog/home-works";

export type RingCategory = { slug: string; name: string; count: number };

const SPEED = 0.00006;
const FULL = Math.PI * 2;

function shortestTurn(from: number, to: number): number {
  const delta = ((((to - from) % FULL) + FULL * 1.5) % FULL) - FULL / 2;
  return from + delta;
}

function useRing(works: readonly HomeWork[], active: string | null) {
  const stage = useRef<HTMLDivElement>(null);
  const items = useRef<(HTMLAnchorElement | null)[]>([]);
  const target = useRef<number | null>(null);

  useEffect(() => {
    if (!active) {
      target.current = null;
      return;
    }
    const indexes = works.flatMap((w, i) => (w.category === active ? [i] : []));
    if (indexes.length === 0) return;
    const mid = (indexes[0]! + indexes.at(-1)!) / 2;
    target.current = -(mid / works.length) * FULL;
  }, [active, works]);

  useEffect(() => {
    const el = stage.current;
    if (!el || works.length === 0) return;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let angle = 0;
    let frame = 0;
    let last = performance.now();
    let visible = true;

    const place = () => {
      const { width, height } = el.getBoundingClientRect();
      const narrow = width < 640;
      const rx = width * (narrow ? 0.46 : 0.44);
      const ry = height * (narrow ? 0.4 : 0.34);
      items.current.forEach((item, i) => {
        if (!item) return;
        const a = (i / works.length) * FULL + angle;
        const depth = Math.cos(a);
        const scale = 0.55 + (depth + 1) * 0.3;
        const x = Math.sin(a) * rx;
        const y = depth * ry;
        item.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%) rotateY(${Math.sin(a) * 38}deg) scale(${scale})`;
        item.style.zIndex = String(Math.round((depth + 1) * 100));
        item.style.setProperty("--depth", String((depth + 1) / 2));
      });
    };

    const tick = (now: number) => {
      const dt = Math.min(now - last, 64);
      last = now;
      if (target.current !== null) {
        const goal = shortestTurn(angle, target.current);
        angle += (goal - angle) * Math.min(1, dt / 260);
      } else if (!still && el.dataset.hold !== "true") {
        angle -= SPEED * dt;
      }
      place();
      if (visible) frame = requestAnimationFrame(tick);
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible) {
        last = performance.now();
        frame = requestAnimationFrame(tick);
      } else cancelAnimationFrame(frame);
    });
    observer.observe(el);
    place();
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [works]);

  return { stage, items };
}

export function PaintingRing({
  works,
  categories,
}: {
  works: readonly HomeWork[];
  categories: readonly RingCategory[];
}) {
  const [active, setActive] = useState<string | null>(null);
  const { stage, items } = useRing(works, active);

  return (
    <section aria-labelledby="categories-title" className="overflow-hidden py-12 md:py-16">
      <div
        ref={stage}
        className="ring-stage max-w-content relative mx-auto"
        data-active={active ?? undefined}
        onMouseEnter={() => stage.current?.setAttribute("data-hold", "true")}
        onMouseLeave={() => stage.current?.removeAttribute("data-hold")}
      >
        <div aria-hidden="true">
          {works.map((work, i) => (
            <Link
              key={work.slug}
              ref={(node) => {
                items.current[i] = node;
              }}
              href={work.href}
              tabIndex={-1}
              className="ring-item"
              data-category={work.category}
              data-dim={active !== null && active !== work.category ? "true" : undefined}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={work.image.src}
                width={work.image.width}
                height={work.image.height}
                alt=""
                style={work.image.style}
                loading="lazy"
                decoding="async"
              />
            </Link>
          ))}
        </div>
        <div className="ring-centre">
          <h2 id="categories-title" className="text-page md:text-hero">
            What I paint
          </h2>
          <p className="text-graphite mx-auto mt-3 max-w-[34ch]">
            Portraits from your photos, plus abstract, nature and calligraphy canvases in oil.
          </p>
          <ul className="mt-6 flex flex-wrap justify-center gap-2">
            {categories.map((category) => (
              <li key={category.slug}>
                <Link
                  href={`/${category.slug}`}
                  className="ring-chip"
                  onMouseEnter={() => setActive(category.slug)}
                  onMouseLeave={() => setActive(null)}
                  onFocus={() => setActive(category.slug)}
                  onBlur={() => setActive(null)}
                >
                  {category.name}
                  {category.count > 0 ? <span className="text-graphite tabular-nums">{category.count}</span> : null}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
