"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ButtonLink } from "@/components/ui/button-link";

type Item = { href: string; label: string };

export function MobileMenu({ items }: { items: readonly Item[] }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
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
        onClick={() => setOpen((value) => !value)}
        className="flex h-11 items-center gap-2 px-2 text-[0.95rem]"
      >
        <span aria-hidden className="relative block h-3 w-5">
          <span
            className={`bg-charcoal absolute left-0 h-px w-5 transition-transform duration-300 ${open ? "top-1.5 rotate-45" : "top-0"}`}
          />
          <span
            className={`bg-charcoal absolute left-0 h-px w-5 transition-transform duration-300 ${open ? "top-1.5 -rotate-45" : "top-3"}`}
          />
        </span>
        {open ? "Close" : "Menu"}
      </button>
      {open
        ? createPortal(
            <nav
              id="mobile-menu"
              aria-label="Mobile"
              className="bg-wall border-charcoal/10 fixed inset-x-0 top-20 bottom-0 z-40 overflow-y-auto border-t px-6 pt-6 pb-10"
            >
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
              <ButtonLink href="/commission" onClick={() => setOpen(false)} className="mt-8 w-full whitespace-nowrap">
                Commission a painting
              </ButtonLink>
            </nav>,
            document.body,
          )
        : null}
    </div>
  );
}
