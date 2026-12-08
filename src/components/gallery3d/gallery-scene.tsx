"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState, type RefObject } from "react";
import { moveWithCollisions } from "@/modules/gallery3d/collision";
import { ROOM, type Gallery } from "@/modules/gallery3d/layout";
import { arrived, movementInput, stepAngle, type ControlState } from "./controls";
import { PaintingMesh } from "./painting-mesh";

const EYE = 1.6;
const SPEED = 2.4;
const LOAD_DISTANCE = 16;
const WALL = "#efe9df";

type Props = {
  gallery: Gallery;
  controls: RefObject<ControlState>;
  onSelect: (id: string) => void;
  onRoom: (id: string) => void;
};

function Player({
  gallery,
  controls,
  onRoom,
  onPosition,
}: Omit<Props, "onSelect"> & { onPosition: (x: number) => void }) {
  const camera = useThree((s) => s.camera);
  const pos = useRef({ x: gallery.spawn.x, z: gallery.spawn.z });
  const yaw = useRef(gallery.spawn.yaw);
  const pitch = useRef(0);
  const room = useRef("");
  const lastX = useRef(Number.NaN);

  useEffect(() => {
    camera.rotation.order = "YXZ";
  }, [camera]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.1);
    const c = controls.current;
    yaw.current += c.lookX;
    pitch.current = Math.max(-0.6, Math.min(0.6, pitch.current + c.lookY));
    c.lookX = 0;
    c.lookY = 0;
    if (c.target) {
      const t = Math.min(1, dt * 3);
      pos.current = {
        x: pos.current.x + (c.target.x - pos.current.x) * t,
        z: pos.current.z + (c.target.z - pos.current.z) * t,
      };
      yaw.current = stepAngle(yaw.current, c.target.yaw, t);
      pitch.current *= 1 - t;
      if (arrived(pos.current, yaw.current, c.target)) c.target = null;
    } else {
      const { forward, strafe } = movementInput(c);
      if (forward || strafe) {
        c.target = null;
        const s = Math.sin(yaw.current);
        const k = Math.cos(yaw.current);
        const step = SPEED * dt;
        const move = { x: (-s * forward + k * strafe) * step, z: (-k * forward - s * strafe) * step };
        pos.current = moveWithCollisions(pos.current, move, gallery.walls);
      }
    }
    camera.position.set(pos.current.x, EYE, pos.current.z);
    camera.rotation.set(pitch.current, yaw.current, 0);
    const here = gallery.rooms.find((r) => pos.current.x >= r.x0 && pos.current.x < r.x1)?.id ?? "";
    if (here && here !== room.current) {
      room.current = here;
      onRoom(here);
    }
    if (Number.isNaN(lastX.current) || Math.abs(pos.current.x - lastX.current) > 2) {
      lastX.current = pos.current.x;
      onPosition(pos.current.x);
    }
  });
  return null;
}

function Building({ gallery }: { gallery: Gallery }) {
  const length = gallery.rooms.at(-1)?.x1 ?? 10;
  const thickness = ROOM.wallThickness;
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[length / 2, 0, 0]}>
        <planeGeometry args={[length, ROOM.depth]} />
        <meshStandardMaterial color="#8a6a4c" roughness={0.8} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[length / 2, ROOM.height, 0]}>
        <planeGeometry args={[length, ROOM.depth]} />
        <meshStandardMaterial color="#f7f3ec" />
      </mesh>
      {gallery.walls.map((w, i) => {
        const dx = w.x2 - w.x1;
        const dz = w.z2 - w.z1;
        const along = Math.hypot(dx, dz);
        return (
          <mesh
            key={i}
            position={[(w.x1 + w.x2) / 2, ROOM.height / 2, (w.z1 + w.z2) / 2]}
            rotation={[0, -Math.atan2(dz, dx), 0]}
          >
            <boxGeometry args={[along + thickness, ROOM.height, thickness]} />
            <meshStandardMaterial color={WALL} roughness={0.95} />
          </mesh>
        );
      })}
      {gallery.rooms.map((r) => (
        <pointLight
          key={r.id}
          position={[(r.x0 + r.x1) / 2, ROOM.height - 0.3, 0]}
          intensity={6}
          distance={14}
          decay={1.4}
        />
      ))}
    </group>
  );
}

export default function GalleryScene({ gallery, controls, onSelect, onRoom }: Props) {
  const [playerX, setPlayerX] = useState(gallery.spawn.x);
  return (
    <Canvas
      dpr={[1, 1.5]}
      camera={{ fov: 70, near: 0.1, far: 80, position: [gallery.spawn.x, EYE, gallery.spawn.z] }}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      data-testid="gallery-canvas"
    >
      <color attach="background" args={["#f7f3ec"]} />
      <ambientLight intensity={1.4} />
      <hemisphereLight args={["#fff8ee", "#6b5844", 0.8]} />
      <Building gallery={gallery} />
      {gallery.placements.map((p) => (
        <PaintingMesh key={p.id} painting={p} load={Math.abs(p.x - playerX) < LOAD_DISTANCE} onSelect={onSelect} />
      ))}
      <Player gallery={gallery} controls={controls} onRoom={onRoom} onPosition={setPlayerX} />
    </Canvas>
  );
}
