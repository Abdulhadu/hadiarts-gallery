"use client";

import { useEffect, useState } from "react";
import { SRGBColorSpace, TextureLoader, type Texture } from "three";
import type { ThreeEvent } from "@react-three/fiber";
import type { Placement } from "@/modules/gallery3d/layout";

const FRAME = 0.05;
const DEPTH = 0.04;
const CLICK_SLOP = 6;

export function PaintingMesh({
  painting,
  load,
  onSelect,
}: {
  painting: Placement;
  load: boolean;
  onSelect: (id: string) => void;
}) {
  const [texture, setTexture] = useState<Texture | null>(null);

  useEffect(() => {
    if (!load || texture) return;
    let cancelled = false;
    const loader = new TextureLoader();
    loader.setCrossOrigin("anonymous");
    loader.load(painting.imageUrl, (t) => {
      if (cancelled) return t.dispose();
      t.colorSpace = SRGBColorSpace;
      t.anisotropy = 4;
      setTexture(t);
    });
    return () => {
      cancelled = true;
    };
  }, [load, texture, painting.imageUrl]);

  useEffect(() => () => texture?.dispose(), [texture]);

  function click(event: ThreeEvent<MouseEvent>) {
    if (event.delta > CLICK_SLOP) return;
    event.stopPropagation();
    onSelect(painting.id);
  }

  return (
    <group position={[painting.x, painting.y, painting.z]} rotation={[0, painting.rotationY, 0]}>
      <mesh position={[0, 0, DEPTH / 2]} onClick={click}>
        <boxGeometry args={[painting.widthM + FRAME * 2, painting.heightM + FRAME * 2, DEPTH]} />
        <meshStandardMaterial color="#5b3a22" roughness={0.6} />
      </mesh>
      <mesh position={[0, 0, DEPTH + 0.002]} onClick={click}>
        <planeGeometry args={[painting.widthM, painting.heightM]} />
        {texture ? <meshBasicMaterial map={texture} toneMapped={false} /> : <meshStandardMaterial color="#d8d0c4" />}
      </mesh>
    </group>
  );
}
