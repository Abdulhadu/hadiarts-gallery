import type { CSSProperties } from "react";
import type { CardMedia } from "@/modules/catalog/catalog-types";
import { dimensionsLabel, type FrameStyle } from "@/modules/catalog/display";
import { roomScale, WALL } from "@/modules/catalog/room-scale";
import { FramedArtwork } from "./framed-artwork";
import { Floor, FloorLamp, Plant, Sofa } from "./room-furniture";

const SOFA = { widthCm: 200, heightCm: 85 };
const LAMP = { leftCm: 262, widthCm: 34, heightCm: 160 };
const PLANT = { leftCm: 20, widthCm: 36, heightCm: 95 };
const CENTRE_CM = 150;
const CLEARANCE_CM = 15;

type Props = {
  attributes: Record<string, unknown>;
  image: { src: string; alt: string; style?: CSSProperties } & Pick<CardMedia, "width" | "height">;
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
      <div className="mx-auto mt-8 w-full max-w-[760px]">
        <div
          data-testid="room-preview"
          className="relative aspect-[6/5] w-full overflow-hidden"
          style={{ background: "radial-gradient(ellipse at 50% 30%, #f1ebdf 0%, #e6dece 60%, #d9cfbd 100%)" }}
        >
          <div className="absolute inset-x-0 bottom-0 h-[4%] bg-[#f3eee4] shadow-[0_-1px_0_rgb(0_0_0/0.06)]" />
          <Plant
            left={pct(PLANT.leftCm, WALL.widthCm)}
            width={pct(PLANT.widthCm, WALL.widthCm)}
            height={pct(PLANT.heightCm, WALL.heightCm)}
          />
          <FloorLamp
            left={pct(LAMP.leftCm, WALL.widthCm)}
            width={pct(LAMP.widthCm, WALL.widthCm)}
            height={pct(LAMP.heightCm, WALL.heightCm)}
          />
          <Sofa
            left={pct((WALL.widthCm - SOFA.widthCm) / 2, WALL.widthCm)}
            width={pct(SOFA.widthCm, WALL.widthCm)}
            height={pct(SOFA.heightCm, WALL.heightCm)}
          />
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
                style={image.style}
                width={image.width}
                height={image.height}
                loading="lazy"
                decoding="async"
                className="!h-full object-cover"
              />
            </FramedArtwork>
          </div>
        </div>
        <Floor />
      </div>
      <figcaption id="room-caption" className="text-graphite mx-auto mt-4 max-w-[760px] text-sm">
        {scale.capped
          ? "This painting is shown smaller than life so it fits the view."
          : "Shown to scale on a 3 m wide wall above a 2 m sofa."}{" "}
        {dimensionsLabel(attributes)}
      </figcaption>
    </figure>
  );
}
