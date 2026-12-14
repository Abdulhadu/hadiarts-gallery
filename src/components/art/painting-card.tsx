import Link from "next/link";
import type { GalleryCard } from "@/modules/catalog/display";
import { FramedArtwork } from "./framed-artwork";

type Props = { card: GalleryCard; sizes: string };

export function PaintingCard({ card, sizes }: Props) {
  return (
    <Link href={card.href} className="group block">
      <FramedArtwork frame={card.frame}>
        {card.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={card.image.src}
            srcSet={card.image.srcSet}
            sizes={sizes}
            width={card.image.width}
            height={card.image.height}
            alt={card.image.alt}
            style={card.image.style}
            loading="lazy"
            decoding="async"
          />
        ) : (
          <span className="text-graphite flex aspect-[4/5] items-center justify-center text-sm">Photo coming soon</span>
        )}
      </FramedArtwork>
      <span className="font-display mt-6 block text-center text-xl">{card.title}</span>
      {card.label ? <span className="museum-label block text-center">{card.label}</span> : null}
      <span className="mt-1 block text-center text-sm">{card.price}</span>
    </Link>
  );
}
