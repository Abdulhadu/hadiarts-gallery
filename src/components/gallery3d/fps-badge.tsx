"use client";

import { useEffect, useRef } from "react";

export function FpsBadge() {
  const label = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    let frames = 0;
    let start = performance.now();
    let id = requestAnimationFrame(function tick(now) {
      frames++;
      if (now - start >= 1000) {
        if (label.current) label.current.textContent = `${Math.round((frames * 1000) / (now - start))} fps`;
        frames = 0;
        start = now;
      }
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <p
      ref={label}
      data-testid="fps"
      className="bg-charcoal/80 pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-2 py-1 font-mono text-xs text-white"
    >
      … fps
    </p>
  );
}
