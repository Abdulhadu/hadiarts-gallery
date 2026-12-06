import { PlaceholderCanvas } from "@/components/art/placeholder-canvas";
import { ButtonLink } from "@/components/ui/button-link";
import { formatSize, heroWork } from "@/modules/catalog/sample-works";

export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="spotlight-art text-canvas">
      <div className="max-w-content mx-auto grid min-h-[calc(100svh-5rem)] items-center gap-12 px-5 py-14 md:px-8 lg:grid-cols-[1fr_minmax(0,30rem)] lg:gap-20 lg:py-20">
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
        <figure className="hang order-1 mx-auto w-[78%] max-w-[26rem] lg:order-2 lg:w-full">
          <div className="outline-gold/50 border-[6px] border-[#2a2622] p-0 outline outline-1">
            <PlaceholderCanvas
              palette={heroWork.palette}
              ratio={heroWork.widthIn / heroWork.heightIn}
              label={`${heroWork.title}, ${heroWork.medium.toLowerCase()}`}
            />
          </div>
          <figcaption className="border-gold/60 mt-6 border-l pl-4">
            <span className="font-display text-canvas text-xl">{heroWork.title}</span>
            <span className="museum-label text-canvas/55 block">
              {heroWork.medium}, {formatSize(heroWork)}
            </span>
          </figcaption>
        </figure>
      </div>
    </section>
  );
}
