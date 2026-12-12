"use client";

import { useEffect } from "react";
import { eventFromElement, track } from "@/lib/analytics";

export function AnalyticsClicks() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const el = e.target instanceof Element ? e.target.closest<HTMLElement>("[data-event]") : null;
      const found = el ? eventFromElement({ ...el.dataset }) : null;
      if (found) track(found.event, found.props);
    };
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);
  return null;
}
