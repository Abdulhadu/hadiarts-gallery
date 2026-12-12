import Link from "next/link";
import { site } from "@/lib/site";
import { whatsappLink } from "@/lib/whatsapp";
import { Wordmark } from "./wordmark";

export function Footer() {
  return (
    <footer className="bg-studio text-canvas/75">
      <div className="max-w-content mx-auto grid gap-12 px-5 py-16 md:grid-cols-[1.2fr_1fr_1fr] md:px-8">
        <div className="max-w-sm">
          <Wordmark tone="light" />
          <p className="mt-5 text-[0.95rem]">
            Original oil paintings and commissioned portraits, painted by hand in Pakistan and shipped worldwide by DHL
            Express.
          </p>
        </div>
        <nav aria-label="Explore">
          <h2 className="text-canvas font-sans text-sm font-medium">Explore</h2>
          <ul className="mt-4 space-y-2 text-[0.95rem]">
            {site.nav.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:text-gold">
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Help">
          <h2 className="text-canvas font-sans text-sm font-medium">Help</h2>
          <ul className="mt-4 space-y-2 text-[0.95rem]">
            {site.footer.map((item) => (
              <li key={item.href}>
                <Link href={item.href} className="hover:text-gold">
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <a
                href={whatsappLink(site.whatsappNumber, site.whatsappGreeting)}
                className="hover:text-gold"
                data-event="whatsapp_clicked"
                data-source="footer"
              >
                WhatsApp
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-canvas/10 border-t">
        <p className="max-w-content text-canvas/50 mx-auto px-5 py-6 text-sm md:px-8">
          © {new Date().getFullYear()} {site.name}. All paintings are original works.
        </p>
      </div>
    </footer>
  );
}
