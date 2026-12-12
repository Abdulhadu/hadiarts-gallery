import type { Metadata } from "next";
import Image from "next/image";
import { ButtonLink } from "@/components/ui/button-link";

export const metadata: Metadata = {
  alternates: { canonical: "/about" },
  title: "About Hadi",
  description:
    "Hadi paints portraits, abstract and nature paintings by hand in oil, in Pakistan, and ships them worldwide.",
};

export default function AboutPage() {
  return (
    <section className="max-w-content mx-auto px-5 py-14 md:px-8 md:py-16">
      <h1 className="text-page md:text-hero">About Hadi</h1>
      <div className="text-graphite mt-6 max-w-[60ch] space-y-5 text-lg">
        <p>
          I am Hadi, the painter behind HadiArts Gallery. Every painting here is made by hand in oil, in Pakistan, and
          shipped to buyers around the world.
        </p>
        <p>
          I paint portraits from your photos, textured abstract canvases, and nature scenes. Each commission is painted
          to order, and you see a sketch of the composition before I start in paint.
        </p>
      </div>
      <div className="mt-10 flex flex-wrap gap-4">
        <ButtonLink href="/commission">Commission a painting</ButtonLink>
        <ButtonLink href="/gallery" variant="ghost-dark">
          See the gallery
        </ButtonLink>
      </div>
      <figure className="mt-14">
        <div className="grid grid-cols-2 gap-3 md:gap-6">
          <div className="relative aspect-square overflow-hidden">
            <Image
              src="/images/hadi-painting-1.webp"
              alt="Hadi at an easel, painting sunflowers in oil"
              fill
              priority
              sizes="(min-width: 1280px) 600px, 50vw"
              className="object-cover"
            />
          </div>
          <div className="relative aspect-square overflow-hidden">
            <Image
              src="/images/hadi-painting-2.webp"
              alt="Close view of Hadi adding detail to a still life with a fine brush"
              fill
              sizes="(min-width: 1280px) 600px, 50vw"
              className="object-cover object-right"
            />
          </div>
        </div>
        <figcaption className="museum-label text-graphite mt-4">Hadi at work on a sunflower still life.</figcaption>
      </figure>
    </section>
  );
}
