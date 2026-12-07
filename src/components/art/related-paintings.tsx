import type { GalleryCard } from "@/modules/catalog/display";
import { PaintingCard } from "./painting-card";

export function RelatedPaintings({ cards }: { cards: GalleryCard[] }) {
  if (cards.length === 0) return null;
  return (
    <section aria-labelledby="related-title" className="mt-24">
      <h2 id="related-title" className="text-section">
        More paintings you may like
      </h2>
      <ul className="mt-10 grid grid-cols-2 gap-x-5 gap-y-12 md:gap-x-10 lg:grid-cols-4">
        {cards.map((card) => (
          <li key={card.slug} className="px-1 pt-1">
            <PaintingCard card={card} sizes="(min-width: 1024px) 22vw, 45vw" />
          </li>
        ))}
      </ul>
    </section>
  );
}
