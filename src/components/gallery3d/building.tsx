"use client";

import { useMemo } from "react";
import { BoxGeometry, PlaneGeometry, type BufferGeometry } from "three";
import { ROOM, type Gallery, type RoomTone, type Wall } from "@/modules/gallery3d/layout";
import { galleryTextures } from "./textures";

const PLASTER_TILE = 2.4;
const FLOOR_TILE = 1.8;
const SKIRT = 0.14;
const CROWN = 0.1;
const TRIM = 0.09;

function scaleUv(geometry: BufferGeometry, u: number, v: number): BufferGeometry {
  const uv = geometry.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v);
  uv.needsUpdate = true;
  return geometry;
}

function wallFrame(w: Wall) {
  const dx = w.x2 - w.x1;
  const dz = w.z2 - w.z1;
  return {
    length: Math.hypot(dx, dz),
    position: [(w.x1 + w.x2) / 2, (w.z1 + w.z2) / 2] as const,
    rotation: -Math.atan2(dz, dx),
  };
}

const SKIRT_COLOR: Record<RoomTone, string> = { light: "#f4f1ea", dark: "#262d29" };

function WallPiece({ wall, front, back }: { wall: Wall; front: RoomTone; back: RoomTone }) {
  const t = ROOM.wallThickness;
  const { length, position, rotation } = wallFrame(wall);
  const geometry = useMemo(
    () =>
      scaleUv(new BoxGeometry(length + t, ROOM.height, t / 2), (length + t) / PLASTER_TILE, ROOM.height / PLASTER_TILE),
    [length, t],
  );
  return (
    <group position={[position[0], 0, position[1]]} rotation={[0, rotation, 0]}>
      {(
        [
          [1, front],
          [-1, back],
        ] as const
      ).map(([side, tone]) => (
        <group key={side}>
          <mesh geometry={geometry} position={[0, ROOM.height / 2, (side * t) / 4]}>
            <WallMaterial tone={tone} />
          </mesh>
          <group position={[0, 0, side * (t / 2 + 0.003)]} rotation={[0, side > 0 ? 0 : Math.PI, 0]}>
            <mesh position={[0, 0.45, 0]} renderOrder={1}>
              <planeGeometry args={[length, 0.9]} />
              <ShadeMaterial />
            </mesh>
            <mesh position={[0, ROOM.height - 0.35, 0]} rotation={[0, 0, Math.PI]} renderOrder={1}>
              <planeGeometry args={[length, 0.7]} />
              <ShadeMaterial />
            </mesh>
          </group>
          <mesh position={[0, SKIRT / 2, side * (t / 4 + 0.01)]}>
            <boxGeometry args={[length + t + 0.03, SKIRT, t / 2 + 0.02]} />
            <meshStandardMaterial color={SKIRT_COLOR[tone]} roughness={0.45} />
          </mesh>
        </group>
      ))}
      <mesh position={[0, ROOM.height - CROWN / 2, 0]}>
        <boxGeometry args={[length + t + 0.05, CROWN, t + 0.08]} />
        <meshStandardMaterial color="#f6f3ed" roughness={0.6} />
      </mesh>
    </group>
  );
}

function ShadeMaterial() {
  const { shade } = galleryTextures();
  return <meshBasicMaterial map={shade} transparent opacity={0.35} depthWrite={false} />;
}

const WALL_COLOR: Record<RoomTone, string> = { light: "#fbf8f2", dark: "#3a4640" };

function WallMaterial({ tone }: { tone: RoomTone }) {
  const { plaster } = galleryTextures();
  return (
    <meshStandardMaterial map={plaster} bumpMap={plaster} bumpScale={0.6} roughness={0.92} color={WALL_COLOR[tone]} />
  );
}

function DoorTrim({ x, east, west }: { x: number; east: RoomTone; west: RoomTone }) {
  const half = ROOM.doorHalfWidth;
  const top = 2.6;
  const depth = ROOM.wallThickness + 0.06;
  return (
    <group position={[x, 0, 0]}>
      {[-half, half].map((z) => (
        <mesh key={z} position={[0, top / 2, z + (z > 0 ? -TRIM / 2 : TRIM / 2)]}>
          <boxGeometry args={[depth, top, TRIM]} />
          <meshStandardMaterial color="#3b2717" roughness={0.5} />
        </mesh>
      ))}
      {(
        [
          [1, east],
          [-1, west],
        ] as const
      ).map(([side, tone]) => (
        <mesh key={side} position={[(side * ROOM.wallThickness) / 4, top + (ROOM.height - top) / 2, 0]}>
          <boxGeometry args={[ROOM.wallThickness / 2, ROOM.height - top, half * 2]} />
          <WallMaterial tone={tone} />
        </mesh>
      ))}
      <mesh position={[0, top - TRIM / 2, 0]}>
        <boxGeometry args={[depth, TRIM, half * 2]} />
        <meshStandardMaterial color="#3b2717" roughness={0.5} />
      </mesh>
    </group>
  );
}

function Bench({ x, z, length, depth }: { x: number; z: number; length: number; depth: number }) {
  return (
    <group position={[x, 0, z]}>
      <mesh position={[0, 0.43, 0]}>
        <boxGeometry args={[length, 0.08, depth]} />
        <meshStandardMaterial color="#2c2622" roughness={0.75} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} position={[(side * (length - 0.16)) / 2, 0.2, 0]}>
          <boxGeometry args={[0.08, 0.4, depth - 0.06]} />
          <meshStandardMaterial color="#4a2f1d" roughness={0.5} />
        </mesh>
      ))}
    </group>
  );
}

export function Building({ gallery }: { gallery: Gallery }) {
  const length = gallery.rooms.at(-1)?.x1 ?? 10;
  const { wood } = galleryTextures();
  const tones = new Map(gallery.rooms.map((r) => [r.id, r.tone]));
  const toneOf = (id?: string): RoomTone => (id ? (tones.get(id) ?? "light") : "light");
  const floor = useMemo(
    () => scaleUv(new PlaneGeometry(length, ROOM.depth), length / FLOOR_TILE, ROOM.depth / FLOOR_TILE),
    [length],
  );
  return (
    <group>
      <mesh geometry={floor} rotation={[-Math.PI / 2, 0, 0]} position={[length / 2, 0, 0]}>
        <meshStandardMaterial map={wood} roughness={0.3} metalness={0} envMapIntensity={0.8} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[length / 2, ROOM.height, 0]}>
        <planeGeometry args={[length, ROOM.depth]} />
        <meshStandardMaterial color="#f6f2ea" emissive="#6a645b" roughness={1} />
      </mesh>
      {gallery.rooms.map((r) =>
        [-1.5, 1.5].map((z) => (
          <mesh
            key={`${r.id}${z}`}
            rotation={[Math.PI / 2, 0, 0]}
            position={[(r.x0 + r.x1) / 2, ROOM.height - 0.01, z]}
          >
            <planeGeometry args={[Math.max(2, r.x1 - r.x0 - 2.5), 0.5]} />
            <meshBasicMaterial color="#fff8ec" toneMapped={false} />
          </mesh>
        )),
      )}
      {gallery.walls.map((w, i) => (
        <WallPiece key={i} wall={w} front={toneOf(w.otherRoomId ?? w.roomId)} back={toneOf(w.roomId)} />
      ))}
      {gallery.rooms.slice(1).map((r, i) => (
        <DoorTrim key={r.id} x={r.x0} east={r.tone} west={gallery.rooms[i]!.tone} />
      ))}
      {gallery.benches.map((b) => (
        <Bench key={b.roomId} {...b} />
      ))}
    </group>
  );
}
