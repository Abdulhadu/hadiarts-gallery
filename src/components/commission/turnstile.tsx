"use client";

import { useEffect, useRef } from "react";

type TurnstileApi = {
  render: (el: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";

function loadScript(): Promise<TurnstileApi> {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  return new Promise((resolve, reject) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${SCRIPT}"]`);
    const script = existing ?? Object.assign(document.createElement("script"), { src: SCRIPT, async: true });
    script.addEventListener("load", () => (window.turnstile ? resolve(window.turnstile) : reject(new Error("no api"))));
    script.addEventListener("error", () => reject(new Error("blocked")));
    if (!existing) document.head.appendChild(script);
  });
}

type Props = { siteKey: string; onToken: (token: string) => void; onError: (message: string) => void };

export function Turnstile({ siteKey, onToken, onError }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const handlers = useRef({ onToken, onError });
  handlers.current = { onToken, onError };

  useEffect(() => {
    let widget: string | null = null;
    let cancelled = false;
    loadScript()
      .then((api) => {
        if (cancelled || !box.current) return;
        widget = api.render(box.current, {
          sitekey: siteKey,
          callback: (token: string) => handlers.current.onToken(token),
          "error-callback": () => handlers.current.onError("The security check could not load. Reload the page."),
          "expired-callback": () => handlers.current.onError("The security check expired. Please tick it again."),
        });
      })
      .catch(() => handlers.current.onError("The security check could not load. Turn off blockers and reload."));
    return () => {
      cancelled = true;
      if (widget && window.turnstile) window.turnstile.remove(widget);
    };
  }, [siteKey]);

  return <div ref={box} className="min-h-[65px]" />;
}
