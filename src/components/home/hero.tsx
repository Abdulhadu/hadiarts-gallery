import { ButtonLink } from "@/components/ui/button-link";
import type { HeroSlide } from "@/modules/catalog/hero-selection";
import { HeroRotator } from "./hero-rotator";

export function Hero({ slides }: { slides: readonly HeroSlide[] }) {
  return (
    <section aria-labelledby="hero-title" className="spotlight-art text-canvas">
      <div className="max-w-content mx-auto grid min-h-[calc(100svh-5rem)] items-center gap-12 px-5 py-14 md:px-8 lg:grid-cols-[1fr_minmax(0,34rem)] lg:gap-20 lg:py-20">
        <div className="order-2 lg:order-1">
          <h1 id="hero-title" className="md:text-hero max-w-[16ch] text-[2.25rem] leading-[1.08]">
            Hand-painted oil portraits and canvases, from your photo to your wall
          </h1>
          <p className="text-canvas/70 mt-6 max-w-[46ch]">
            Send a photo of someone you love, a pet, or a place. It comes back as an original oil painting, shipped to
            your door.
          </p>
          <div className="mt-10 flex flex-wrap gap-4">
            <ButtonLink href="/commission">Commission a painting</ButtonLink>
            <ButtonLink href="/virtual-gallery" variant="ghost-light">
              Walk the gallery
            </ButtonLink>
          </div>
        </div>
        <HeroRotator slides={slides} />
      </div>
    </section>
  );
}
