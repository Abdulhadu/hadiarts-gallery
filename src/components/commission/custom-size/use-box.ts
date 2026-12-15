"use client";

import { useEffect, useState, type RefObject } from "react";

export function useBox(ref: RefObject<Element | null>, initial = { w: 0, h: 0 }) {
  const [box, setBox] = useState(initial);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setBox({ w: entry.contentRect.width, h: entry.contentRect.height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return box;
}
