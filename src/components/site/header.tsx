import Link from "next/link";
import { ButtonLink } from "@/components/ui/button-link";
import { site } from "@/lib/site";
import { Wordmark } from "./wordmark";

export function Header() {
  return (
    <header className="border-charcoal/8 bg-wall/92 sticky top-0 z-40 border-b backdrop-blur-md">
      <a
        href="#main"
        className="focus:bg-canvas sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:px-4 focus:py-2"
      >
        Skip to content
      </a>
      <div className="max-w-content mx-auto flex h-20 items-center justify-between gap-6 px-5 md:px-8">
        <Wordmark />
        <nav aria-label="Main" className="hidden lg:block">
          <ul className="flex items-center gap-8 text-[0.95rem]">
            {site.nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="text-charcoal/80 hover:text-sienna transition-colors">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex items-center gap-3">
          <ButtonLink href="/commission" className="hidden min-h-11 px-5 sm:inline-flex">
            Commission a painting
          </ButtonLink>
          <details className="group relative lg:hidden">
            <summary className="flex h-11 cursor-pointer list-none items-center px-2 text-[0.95rem] [&::-webkit-details-marker]:hidden">
              <span className="group-open:hidden">Menu</span>
              <span className="hidden group-open:inline">Close</span>
            </summary>
            <nav
              aria-label="Mobile"
              className="border-charcoal/10 bg-canvas absolute right-0 mt-3 w-64 border p-5 shadow-[0_20px_40px_-20px_rgb(0_0_0/0.35)]"
            >
              <ul className="space-y-3">
                {site.nav.map((item) => (
                  <li key={item.href}>
                    <Link href={item.href} className="hover:text-sienna block py-1">
                      {item.label}
                    </Link>
                  </li>
                ))}
                <li className="pt-2">
                  <ButtonLink href="/commission" className="w-full">
                    Commission a painting
                  </ButtonLink>
                </li>
              </ul>
            </nav>
          </details>
        </div>
      </div>
    </header>
  );
}
