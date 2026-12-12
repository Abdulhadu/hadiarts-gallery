import type { Metadata } from "next";
import { ContactForm } from "@/components/contact/contact-form";
import { env } from "@/lib/env";
import { site } from "@/lib/site";
import { whatsappLink } from "@/lib/whatsapp";

export const metadata: Metadata = {
  alternates: { canonical: "/contact" },
  title: "Contact",
  description: "Message Hadi about a painting, a commission or your order, by form, email or WhatsApp.",
};

export default function ContactPage() {
  const siteKey = env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
  const chat = whatsappLink(site.whatsappNumber, site.whatsappGreeting);
  return (
    <section className="max-w-content mx-auto px-5 py-14 md:px-8 md:py-16">
      <h1 className="text-page md:text-hero">Contact</h1>
      <p className="text-graphite mt-4 max-w-[60ch]">
        Questions about a painting, a commission or your order. Write below, or message Hadi on WhatsApp.
      </p>
      <div className="mt-12 grid gap-14 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <div className="min-w-0">
          {siteKey ? (
            <ContactForm siteKey={siteKey} whatsapp={chat} />
          ) : (
            <p className="bg-canvas p-6">The form is being set up. Please use WhatsApp for now.</p>
          )}
        </div>
        <aside className="space-y-4">
          <a
            href={chat}
            data-event="whatsapp_clicked"
            data-source="contact"
            className="flex min-h-12 items-center justify-center rounded-[2px] bg-[#177a40] px-5 font-medium text-white"
          >
            Chat on WhatsApp
          </a>
          <p className="text-graphite text-sm">WhatsApp is handy for sharing photos with your question.</p>
          <p className="text-graphite pt-4 text-sm">
            Or email{" "}
            <a href={`mailto:${site.email}`} className="text-sienna break-all underline underline-offset-4">
              {site.email}
            </a>
          </p>
        </aside>
      </div>
    </section>
  );
}
