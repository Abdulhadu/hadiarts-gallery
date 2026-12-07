import Link from "next/link";
import { ButtonLink } from "@/components/ui/button-link";
import { site } from "@/lib/site";
import { MobileMenu } from "./mobile-menu";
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
          <ButtonLink href="/commission" className="hidden min-h-11 px-5 whitespace-nowrap md:inline-flex">
            Commission a painting
          </ButtonLink>
          <MobileMenu items={site.nav} />
        </div>
      </div>
    </header>
  );
}
