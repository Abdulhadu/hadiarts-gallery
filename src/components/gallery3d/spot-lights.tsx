"use client";

import { useEffect, useMemo, useRef } from "react";
import { Object3D, type SpotLight } from "three";
import type { Placement } from "@/modules/gallery3d/layout";
import { nearestSpots, pictureLight, SPOT_COUNT } from "@/modules/gallery3d/lighting";

export function SpotLights({ placements, playerX }: { placements: Placement[]; playerX: number }) {
  const lights = useRef<(SpotLight | null)[]>([]);
  const targets = useMemo(() => Array.from({ length: SPOT_COUNT }, () => new Object3D()), []);

  useEffect(() => {
    const lit = nearestSpots(placements, playerX);
    lights.current.forEach((light, i) => {
      if (!light) return;
      const painting = lit[i];
      light.visible = Boolean(painting);
      if (!painting) return;
      const p = pictureLight(painting);
      light.position.set(p.lamp.x, p.lamp.y, p.lamp.z);
      light.angle = p.angle;
      targets[i]!.position.set(p.target.x, p.target.y, p.target.z);
      targets[i]!.updateMatrixWorld();
    });
  }, [placements, playerX, targets]);

  return (
    <>
      {targets.map((target, i) => (
        <group key={i}>
          <primitive object={target} />
          <spotLight
            ref={(l: SpotLight | null) => {
              lights.current[i] = l;
            }}
            target={target}
            color="#ffe2b8"
            intensity={3.2}
            distance={4}
            decay={2}
            penumbra={0.95}
            angle={0.8}
          />
        </group>
      ))}
    </>
  );
}
