import type { CardMedia } from "@/modules/catalog/catalog-types";
import { dimensionsLabel, type FrameStyle } from "@/modules/catalog/display";
import { roomScale, WALL } from "@/modules/catalog/room-scale";
import { FramedArtwork } from "./framed-artwork";

const SOFA = { widthCm: 200, heightCm: 85 };
const CENTRE_CM = 150;
const CLEARANCE_CM = 15;

type Props = {
  attributes: Record<string, unknown>;
  image: { src: string; alt: string } & Pick<CardMedia, "width" | "height">;
  frame: FrameStyle;
};

export function RoomPreview({ attributes, image, frame }: Props) {
  const scale = roomScale(attributes);
  if (!scale) return null;
  const heightCm = (scale.heightPct / 100) * WALL.heightCm;
  const bottomCm = Math.max(SOFA.heightCm + CLEARANCE_CM, CENTRE_CM - heightCm / 2);
  const pct = (cm: number, of: number) => `${(cm / of) * 100}%`;

  return (
    <figure aria-labelledby="room-caption" className="mt-24">
      <h2 className="text-section">See it on a wall</h2>
      <div className="mx-auto mt-8 w-full max-w-[640px]">
        <div
          data-testid="room-preview"
          className="relative aspect-[6/5] w-full overflow-hidden"
          style={{ background: "linear-gradient(180deg, #ece6da 0%, #e4dccd 80%, #ddd4c4 100%)" }}
        >
          <div
            className="absolute bottom-0 left-1/2 -translate-x-1/2 rounded-t-[14px] bg-[#6b5a4a] shadow-[0_-6px_18px_-8px_rgb(0_0_0/0.4)]"
            style={{ width: pct(SOFA.widthCm, WALL.widthCm), height: pct(SOFA.heightCm, WALL.heightCm) }}
          >
            <div className="absolute inset-x-[4%] top-[18%] h-[34%] rounded-[10px] bg-[#7d6a58]" />
          </div>
          <div
            data-testid="room-painting"
            className="absolute left-1/2 -translate-x-1/2"
            style={{ width: `${scale.widthPct}%`, height: `${scale.heightPct}%`, bottom: pct(bottomCm, WALL.heightCm) }}
          >
            <FramedArtwork frame={frame} size="mini" className="h-full">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image.src}
                alt={image.alt}
                width={image.width}
                height={image.height}
                loading="lazy"
                decoding="async"
                className="!h-full object-cover"
              />
            </FramedArtwork>
          </div>
        </div>
        <div aria-hidden className="h-3 bg-[#b9a78c]" />
      </div>
      <figcaption id="room-caption" className="text-graphite mx-auto mt-4 max-w-[640px] text-sm">
        {scale.capped
          ? "This painting is shown smaller than life so it fits the view."
          : "Shown to scale on a 3 m wide wall above a 2 m sofa."}{" "}
        {dimensionsLabel(attributes)}
      </figcaption>
    </figure>
  );
}
