"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import {
  AdditiveBlending,
  BoxGeometry,
  CylinderGeometry,
  Euler,
  Matrix4,
  PlaneGeometry,
  Quaternion,
  Vector3,
  type BufferGeometry,
  type InstancedMesh,
} from "three";
import type { Placement } from "@/modules/gallery3d/layout";
import { FRAME_FINISH, type FrameStyle } from "@/modules/gallery3d/lighting";
import { paintingParts, type Part } from "@/modules/gallery3d/instances";
import { galleryTextures } from "./textures";

const LAMP_OUT = 0.32;
const BRASS = { color: "#b08d4f", metalness: 0.9, roughness: 0.3 };

function Instances({ parts, geometry, children }: { parts: Part[]; geometry: BufferGeometry; children: ReactNode }) {
  const mesh = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = mesh.current;
    if (!m) return;
    const matrix = new Matrix4();
    const rotation = new Quaternion();
    parts.forEach((p, i) => {
      rotation.setFromEuler(new Euler(0, p.rotationY, 0));
      matrix.compose(new Vector3(...p.position), rotation, new Vector3(...p.scale));
      m.setMatrixAt(i, matrix);
    });
    m.instanceMatrix.needsUpdate = true;
    m.computeBoundingSphere();
  }, [parts]);
  if (parts.length === 0) return null;
  return (
    <instancedMesh ref={mesh} args={[geometry, undefined, parts.length]} frustumCulled={false}>
      {children}
    </instancedMesh>
  );
}

export function PaintingParts({ placements }: { placements: Placement[] }) {
  const parts = useMemo(() => paintingParts(placements), [placements]);
  const geo = useMemo(
    () => ({
      box: new BoxGeometry(1, 1, 1),
      bar: new CylinderGeometry(0.028, 0.028, 1, 16).rotateZ(Math.PI / 2),
      arm: new CylinderGeometry(0.008, 0.008, LAMP_OUT, 8).rotateX(Math.PI / 2).translate(0, 0.03, -LAMP_OUT / 2),
      strip: new PlaneGeometry(0.92, 0.02).rotateX(Math.PI / 2).translate(0, -0.026, 0),
      wash: new PlaneGeometry(1, 1),
    }),
    [],
  );
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);
  const { wash } = galleryTextures();
  return (
    <group>
      {(Object.keys(parts.frames) as FrameStyle[]).map((style) => (
        <Instances key={style} parts={parts.frames[style]} geometry={geo.box}>
          <meshStandardMaterial {...FRAME_FINISH[style]} envMapIntensity={1.2} />
        </Instances>
      ))}
      <Instances parts={parts.lips} geometry={geo.box}>
        <meshStandardMaterial color="#e9e1d0" roughness={0.8} />
      </Instances>
      <Instances parts={parts.lamps} geometry={geo.bar}>
        <meshStandardMaterial {...BRASS} />
      </Instances>
      <Instances parts={parts.lamps} geometry={geo.arm}>
        <meshStandardMaterial {...BRASS} />
      </Instances>
      <Instances parts={parts.lamps} geometry={geo.strip}>
        <meshBasicMaterial color="#fff1cf" toneMapped={false} />
      </Instances>
      <Instances parts={parts.washes} geometry={geo.wash}>
        <meshBasicMaterial map={wash} transparent opacity={0.16} blending={AdditiveBlending} depthWrite={false} />
      </Instances>
    </group>
  );
}
