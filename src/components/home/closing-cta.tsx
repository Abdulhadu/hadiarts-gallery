import { ButtonLink } from "@/components/ui/button-link";
import { site } from "@/lib/site";
import { whatsappLink } from "@/lib/whatsapp";

export function ClosingCta() {
  return (
    <section aria-labelledby="cta-title" className="spotlight text-canvas">
      <div className="max-w-content mx-auto px-5 py-24 text-center md:px-8">
        <h2 id="cta-title" className="text-page mx-auto max-w-[20ch] md:text-[3rem] md:leading-[1.1]">
          Have a photo you would like to see in oil?
        </h2>
        <p className="text-canvas/70 mx-auto mt-5 max-w-[48ch]">
          The order form takes about five minutes. You only pay once you have agreed the price.
        </p>
        <div className="mt-10 flex flex-wrap justify-center gap-4">
          <ButtonLink href="/commission">Commission a painting</ButtonLink>
          <ButtonLink
            href={whatsappLink(site.whatsappNumber, site.whatsappGreeting)}
            variant="ghost-light"
            data-event="whatsapp_clicked"
            data-source="home"
          >
            Ask on WhatsApp
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
