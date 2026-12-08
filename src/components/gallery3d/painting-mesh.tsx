"use client";

import { useEffect, useState } from "react";
import { AdditiveBlending, type Texture } from "three";
import type { ThreeEvent } from "@react-three/fiber";
import type { Placement } from "@/modules/gallery3d/layout";
import { FRAME_FINISH, pictureLight } from "@/modules/gallery3d/lighting";
import type { TextureAction } from "@/modules/gallery3d/streaming";
import { galleryTextures, paintingTexture } from "./textures";

const FRAME = 0.07;
const DEPTH = 0.05;
const LIP = 0.018;
const CLICK_SLOP = 6;

function PictureLamp({ painting }: { painting: Placement }) {
  const light = pictureLight(painting);
  const width = Math.min(0.9, Math.max(0.3, painting.widthM * 0.55));
  const out = Math.abs(light.lamp.z - painting.z);
  return (
    <group position={[0, light.lamp.y - painting.y, 0]}>
      <mesh position={[0, 0.03, out / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.008, 0.008, out, 8]} />
        <meshStandardMaterial color="#b08d4f" metalness={0.9} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0, out]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.028, 0.028, width, 16]} />
        <meshStandardMaterial color="#b08d4f" metalness={0.9} roughness={0.28} />
      </mesh>
      <mesh position={[0, -0.026, out]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[width * 0.92, 0.02]} />
        <meshBasicMaterial color="#fff1cf" toneMapped={false} />
      </mesh>
    </group>
  );
}

export function PaintingMesh({
  painting,
  action,
  onSelect,
}: {
  painting: Placement;
  action: TextureAction;
  onSelect: (id: string) => void;
}) {
  const [texture, setTexture] = useState<Texture | null>(null);
  const finish = FRAME_FINISH[painting.frame];
  const { wash } = galleryTextures();

  useEffect(() => {
    if (action === "drop" && texture) {
      setTexture(null);
      return;
    }
    if (action !== "load" || texture) return;
    let cancelled = false;
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.decoding = "async";
    image.src = painting.imageUrl;
    image
      .decode()
      .then(() => {
        if (cancelled) return;
        setTexture(paintingTexture(image, painting.widthM / painting.heightM));
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [action, texture, painting.imageUrl, painting.widthM, painting.heightM]);

  useEffect(() => () => texture?.dispose(), [texture]);

  function click(event: ThreeEvent<MouseEvent>) {
    if (event.delta > CLICK_SLOP) return;
    event.stopPropagation();
    onSelect(painting.id);
  }

  const w = painting.widthM;
  const h = painting.heightM;
  return (
    <group position={[painting.x, painting.y, painting.z]} rotation={[0, painting.rotationY, 0]}>
      <mesh position={[0, -0.05, 0.004]} renderOrder={1}>
        <planeGeometry args={[w * 1.9 + 0.7, h * 1.6 + 0.9]} />
        <meshBasicMaterial map={wash} transparent opacity={0.16} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0, DEPTH / 2]} onClick={click}>
        <boxGeometry args={[w + FRAME * 2, h + FRAME * 2, DEPTH]} />
        <meshStandardMaterial {...finish} envMapIntensity={1.2} />
      </mesh>
      <mesh position={[0, 0, DEPTH]}>
        <boxGeometry args={[w + LIP * 2, h + LIP * 2, 0.006]} />
        <meshStandardMaterial color="#e9e1d0" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0, DEPTH + 0.006]} onClick={click}>
        <planeGeometry args={[w, h]} />
        {texture ? (
          <meshStandardMaterial key="photo" map={texture} roughness={0.88} metalness={0} envMapIntensity={0} />
        ) : (
          <meshStandardMaterial key="blank" color="#d8d0c4" roughness={0.9} />
        )}
      </mesh>
      <PictureLamp painting={painting} />
    </group>
  );
}
