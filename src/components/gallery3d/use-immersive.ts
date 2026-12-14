"use client";

import { useCallback, useEffect, useState, type RefObject } from "react";

function fullscreenElement(): Element | null {
  return document.fullscreenElement ?? null;
}

export function useImmersive(node: RefObject<HTMLElement | null>) {
  const [immersive, setImmersive] = useState(false);

  const exit = useCallback(() => {
    setImmersive(false);
    if (fullscreenElement()) void document.exitFullscreen().catch(() => undefined);
  }, []);

  const enter = useCallback(() => setImmersive(true), []);

  const goFullscreen = useCallback(() => {
    const el = node.current;
    if (!el || fullscreenElement() || typeof el.requestFullscreen !== "function") return;
    void el.requestFullscreen({ navigationUI: "hide" }).catch(() => undefined);
  }, [node]);

  useEffect(() => {
    if (!immersive) return;
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    const key = (event: KeyboardEvent) => {
      if (event.key === "Escape") exit();
    };
    const change = () => {
      if (!fullscreenElement()) setImmersive((was) => (was && sawFullscreen ? false : was));
      else sawFullscreen = true;
    };
    let sawFullscreen = Boolean(fullscreenElement());
    window.addEventListener("keydown", key);
    document.addEventListener("fullscreenchange", change);
    return () => {
      root.style.overflow = previous;
      window.removeEventListener("keydown", key);
      document.removeEventListener("fullscreenchange", change);
    };
  }, [immersive, exit]);

  return { immersive, enter, exit, goFullscreen };
}
