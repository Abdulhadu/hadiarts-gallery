"use client";

import { useEffect, useState } from "react";
import type { Texture } from "three";
import type { ThreeEvent } from "@react-three/fiber";
import { FRAME_DEPTH, LIP_DEPTH } from "@/modules/gallery3d/instances";
import type { Placement } from "@/modules/gallery3d/layout";
import type { TextureAction } from "@/modules/gallery3d/streaming";
import { paintingTexture } from "./textures";

const CLICK_SLOP = 6;
const NORMAL_PX = 1024;
const SHARP_PX = 2048;

type Loaded = { texture: Texture; px: number };

export function PaintingMesh({
  painting,
  action,
  onSelect,
}: {
  painting: Placement;
  action: TextureAction;
  onSelect: (id: string) => void;
}) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const px = loaded?.px ?? 0;
  const want = action === "sharp" ? SHARP_PX : action === "load" && px === 0 ? NORMAL_PX : 0;

  useEffect(() => {
    if (action === "drop") {
      setLoaded(null);
      return;
    }
    if (want <= px) return;
    let cancelled = false;
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.decoding = "async";
    image.src = want === SHARP_PX ? painting.imageUrlSharp : painting.imageUrl;
    image
      .decode()
      .then(() => {
        if (!cancelled)
          setLoaded({ texture: paintingTexture(image, painting.widthM / painting.heightM, want), px: want });
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [action, want, px, painting.imageUrl, painting.imageUrlSharp, painting.widthM, painting.heightM]);

  useEffect(() => () => loaded?.texture.dispose(), [loaded]);

  function click(event: ThreeEvent<MouseEvent>) {
    if (event.delta > CLICK_SLOP) return;
    event.stopPropagation();
    onSelect(painting.id);
  }

  return (
    <mesh
      position={[
        painting.x + Math.sin(painting.rotationY) * (FRAME_DEPTH + LIP_DEPTH),
        painting.y,
        painting.z + Math.cos(painting.rotationY) * (FRAME_DEPTH + LIP_DEPTH),
      ]}
      rotation={[0, painting.rotationY, 0]}
      onClick={click}
    >
      <planeGeometry args={[painting.widthM, painting.heightM]} />
      {loaded ? (
        <meshStandardMaterial
          key={`photo-${loaded.px}`}
          map={loaded.texture}
          roughness={0.88}
          metalness={0}
          envMapIntensity={0}
        />
      ) : (
        <meshStandardMaterial key="blank" color="#d8d0c4" roughness={0.9} />
      )}
    </mesh>
  );
}
