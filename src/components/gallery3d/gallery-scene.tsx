"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { ACESFilmicToneMapping, PMREMGenerator } from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { moveWithCollisions } from "@/modules/gallery3d/collision";
import { ROOM, solidEdges, type Gallery } from "@/modules/gallery3d/layout";
import { followRoute } from "@/modules/gallery3d/route";
import { nextDpr, planTextures, sampleFps, textureProfile } from "@/modules/gallery3d/streaming";
import { controlsActive, movementInput, type ControlState } from "./controls";
import { Building } from "./building";
import { PaintingMesh } from "./painting-mesh";
import { PaintingParts } from "./painting-parts";
import { SpotLights } from "./spot-lights";

const EYE = 1.6;
const SPEED = 2.4;

type Props = {
  gallery: Gallery;
  controls: RefObject<ControlState>;
  onSelect: (id: string) => void;
  onRoom: (id: string) => void;
  onMove?: (x: number, z: number, yaw: number) => void;
  onLost: () => void;
  start: { x: number; z: number; yaw: number };
};

function Player({
  gallery,
  controls,
  onRoom,
  onMove,
  onPosition,
  start,
}: Omit<Props, "onSelect" | "onLost"> & { onPosition: (x: number, z: number, yaw: number) => void }) {
  const camera = useThree((s) => s.camera);
  const pos = useRef({ x: start.x, z: start.z });
  const yaw = useRef(start.yaw);
  const pitch = useRef(0);
  const room = useRef("");
  const last = useRef({ x: Number.NaN, z: 0, yaw: 0 });
  const edges = useMemo(() => solidEdges(gallery), [gallery]);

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
    if (c.route.length > 0) {
      const next = followRoute({ x: pos.current.x, z: pos.current.z, yaw: yaw.current, route: c.route }, dt);
      pos.current = { x: next.x, z: next.z };
      yaw.current = next.yaw;
      c.route = next.route;
      pitch.current *= 1 - Math.min(1, dt * 3);
    } else {
      const { forward, strafe } = movementInput(c);
      if (forward || strafe) {
        const s = Math.sin(yaw.current);
        const k = Math.cos(yaw.current);
        const step = SPEED * dt;
        const move = { x: (-s * forward + k * strafe) * step, z: (-k * forward - s * strafe) * step };
        pos.current = moveWithCollisions(pos.current, move, edges);
      }
    }
    camera.position.set(pos.current.x, EYE, pos.current.z);
    camera.rotation.set(pitch.current, yaw.current, 0);
    onMove?.(pos.current.x, pos.current.z, yaw.current);
    const here = gallery.rooms.find((r) => pos.current.x >= r.x0 && pos.current.x < r.x1)?.id ?? "";
    if (here && here !== room.current) {
      room.current = here;
      onRoom(here);
    }
    if (
      Number.isNaN(last.current.x) ||
      Math.hypot(pos.current.x - last.current.x, pos.current.z - last.current.z) > 1 ||
      Math.abs(yaw.current - last.current.yaw) > 0.35
    ) {
      last.current = { x: pos.current.x, z: pos.current.z, yaw: yaw.current };
      onPosition(pos.current.x, pos.current.z, yaw.current);
    }
  });
  return null;
}

function Waker({ controls }: { controls: RefObject<ControlState> }) {
  const invalidate = useThree((st) => st.invalidate);
  useEffect(() => {
    let id = requestAnimationFrame(function check() {
      if (controlsActive(controls.current)) invalidate();
      id = requestAnimationFrame(check);
    });
    return () => cancelAnimationFrame(id);
  }, [controls, invalidate]);
  return null;
}

function AdaptiveQuality() {
  const setDpr = useThree((st) => st.setDpr);
  const dpr = useRef(Math.min(1.5, typeof window === "undefined" ? 1 : window.devicePixelRatio));
  const frames = useRef({ count: 0, time: 0 });
  useFrame((_, delta) => {
    const sample = sampleFps(frames.current, delta);
    frames.current = sample.window;
    if (sample.fps === null) return;
    const next = nextDpr(dpr.current, sample.fps, Math.min(1.5, window.devicePixelRatio));
    if (next !== dpr.current) {
      dpr.current = next;
      setDpr(next);
    }
  });
  return null;
}

function ContextGuard({ onLost }: { onLost: () => void }) {
  const gl = useThree((st) => st.gl);
  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (event: Event) => {
      event.preventDefault();
      onLost();
    };
    canvas.addEventListener("webglcontextlost", lost);
    return () => canvas.removeEventListener("webglcontextlost", lost);
  }, [gl, onLost]);
  return null;
}

function Environment() {
  const gl = useThree((st) => st.gl);
  const scene = useThree((st) => st.scene);
  const invalidate = useThree((st) => st.invalidate);
  useEffect(() => {
    const pmrem = new PMREMGenerator(gl);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04, 0.1, 100, { size: 64 }).texture;
    scene.environment = env;
    scene.environmentIntensity = 0.45;
    invalidate();
    return () => {
      scene.environment = null;
      env.dispose();
      pmrem.dispose();
    };
  }, [gl, scene, invalidate]);
  return null;
}

export default function GalleryScene({ gallery, controls, onSelect, onRoom, onMove, onLost, start }: Props) {
  const [player, setPlayer] = useState({ x: start.x, z: start.z, yaw: start.yaw });
  const profile = useMemo(
    () => textureProfile({ coarse: window.matchMedia("(pointer: coarse)").matches, width: window.innerWidth }),
    [],
  );
  const plan = useMemo(() => planTextures(gallery.placements, player, profile), [gallery.placements, player, profile]);
  const rank = useMemo(() => new Map([...plan.keys()].map((id, i) => [id, i])), [plan]);
  return (
    <Canvas
      frameloop="demand"
      dpr={[1, 1.5]}
      camera={{ fov: 68, near: 0.1, far: 80, position: [start.x, EYE, start.z] }}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        toneMapping: ACESFilmicToneMapping,
        toneMappingExposure: 0.95,
      }}
      data-testid="gallery-canvas"
    >
      <color attach="background" args={["#efe9df"]} />
      <ContextGuard onLost={onLost} />
      <Environment />
      <AdaptiveQuality />
      <Waker controls={controls} />
      <hemisphereLight args={["#fff6e6", "#7a5c40", 0.9]} />
      <ambientLight intensity={0.25} />
      {gallery.rooms.map((r) => (
        <pointLight
          key={r.id}
          position={[(r.x0 + r.x1) / 2, ROOM.height - 0.4, 0]}
          color="#fff3e2"
          intensity={7}
          distance={0}
          decay={1.2}
        />
      ))}
      <Building gallery={gallery} />
      <SpotLights placements={gallery.placements} playerX={player.x} />
      <PaintingParts placements={gallery.placements} />
      {gallery.placements.map((p) => (
        <PaintingMesh
          key={p.id}
          painting={p}
          action={plan.get(p.id) ?? "drop"}
          rank={rank.get(p.id) ?? 0}
          profile={profile}
          onSelect={onSelect}
        />
      ))}
      <Player
        gallery={gallery}
        controls={controls}
        onRoom={onRoom}
        onMove={onMove}
        start={start}
        onPosition={(x, z, heading) => setPlayer({ x, z, yaw: heading })}
      />
    </Canvas>
  );
}
