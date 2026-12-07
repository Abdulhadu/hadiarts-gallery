"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ButtonLink } from "@/components/ui/button-link";
import { Wordmark } from "./wordmark";

type Item = { href: string; label: string };

export function MobileMenu({ items }: { items: readonly Item[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-controls="mobile-menu"
        onClick={() => setOpen(true)}
        className="flex h-11 items-center gap-2 px-2 text-[0.95rem] whitespace-nowrap"
      >
        <span aria-hidden className="flex w-5 flex-col gap-1.5">
          <span className="bg-charcoal block h-px w-5" />
          <span className="bg-charcoal block h-px w-5" />
        </span>
        Menu
      </button>
      {open
        ? createPortal(
            <div
              id="mobile-menu"
              role="dialog"
              aria-modal="true"
              aria-label="Site menu"
              className="bg-wall fixed inset-0 z-[60] flex flex-col"
            >
              <div className="border-charcoal/10 flex h-20 shrink-0 items-center justify-between gap-4 border-b px-5">
                <Wordmark />
                <button
                  ref={closeRef}
                  type="button"
                  aria-label="Close menu"
                  onClick={() => setOpen(false)}
                  className="flex h-11 items-center gap-2 px-2 text-[0.95rem] whitespace-nowrap"
                >
                  <span aria-hidden className="relative block h-5 w-5">
                    <span className="bg-charcoal absolute top-1/2 left-0 h-px w-5 rotate-45" />
                    <span className="bg-charcoal absolute top-1/2 left-0 h-px w-5 -rotate-45" />
                  </span>
                  Close
                </button>
              </div>
              <nav aria-label="Mobile" className="flex-1 overflow-y-auto px-6 pt-4 pb-10">
                <ul>
                  {items.map((item) => (
                    <li key={item.href} className="border-charcoal/10 border-b">
                      <Link
                        href={item.href}
                        onClick={() => setOpen(false)}
                        aria-current={pathname === item.href ? "page" : undefined}
                        className="font-display hover:text-sienna aria-[current=page]:text-sienna flex min-h-14 items-center text-2xl"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
                <ButtonLink
                  href="/commission"
                  onClick={() => setOpen(false)}
                  className="mt-8 w-full px-4 text-base whitespace-nowrap"
                >
                  Commission a painting
                </ButtonLink>
              </nav>
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
