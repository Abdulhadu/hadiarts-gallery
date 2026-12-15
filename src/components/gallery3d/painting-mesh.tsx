"use client";

import { useEffect, useState } from "react";
import type { Texture } from "three";
import type { ThreeEvent } from "@react-three/fiber";
import { FRAME_DEPTH, LIP_DEPTH } from "@/modules/gallery3d/instances";
import type { Placement } from "@/modules/gallery3d/layout";
import { createLoadQueue } from "@/modules/gallery3d/load-queue";
import { sizedTextureUrl, type TextureAction, type TextureProfile } from "@/modules/gallery3d/streaming";
import { paintingTexture } from "./textures";

const CLICK_SLOP = 6;
const RETRY_MS = 1500;
const THUMB_PX = 128;
const THUMB_PRIORITY = 1000;
const queue = createLoadQueue(6);

type Loaded = { texture: Texture; px: number };

function loadTexture(url: string, aspect: number, px: number, isLive: () => boolean): Promise<Texture | null> {
  return new Promise((resolve) => {
    const attempt = (tries: number) => {
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.decoding = "async";
      image.onload = () => resolve(isLive() ? paintingTexture(image, aspect, px) : null);
      image.onerror = () => {
        if (isLive() && tries > 0) window.setTimeout(() => attempt(tries - 1), RETRY_MS);
        else resolve(null);
      };
      image.src = sizedTextureUrl(url, px);
    };
    attempt(1);
  });
}

function useTexture(url: string, aspect: number, px: number, priority: number): Loaded | null {
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  useEffect(() => {
    if (px === 0) {
      setLoaded(null);
      return;
    }
    let live = true;
    const cancel = queue.add(priority, async () => {
      const texture = await loadTexture(url, aspect, px, () => live);
      if (texture && live) setLoaded({ texture, px });
      else texture?.dispose();
    });
    return () => {
      live = false;
      cancel();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url, aspect, px]);
  useEffect(() => () => loaded?.texture.dispose(), [loaded]);
  return loaded;
}

export function PaintingMesh({
  painting,
  action,
  rank,
  profile,
  onSelect,
}: {
  painting: Placement;
  action: TextureAction;
  rank: number;
  profile: TextureProfile;
  onSelect: (id: string) => void;
}) {
  const aspect = painting.widthM / painting.heightM;
  const thumb = useTexture(painting.imageUrl, aspect, THUMB_PX, THUMB_PRIORITY + rank);
  const [px, setPx] = useState(0);
  useEffect(() => {
    if (action === "sharp") setPx(profile.sharpPx);
    else if (action === "load") setPx(profile.normalPx);
    else if (action === "drop") setPx(0);
  }, [action, profile]);
  const full = useTexture(painting.imageUrl, aspect, px, rank);
  const shown = full ?? thumb;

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
      {shown ? (
        <meshStandardMaterial
          key={`photo-${shown.px}`}
          map={shown.texture}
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
