"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { track } from "@/lib/analytics";
import { viewpointFor, type Viewpoint } from "@/modules/gallery3d/collision";
import { roomEntry } from "@/modules/gallery3d/map";
import { planRoute } from "@/modules/gallery3d/route";
import type { Gallery } from "@/modules/gallery3d/layout";
import { controlsActive, createControls, MOVE_KEYS, type ControlState } from "./controls";
import { FpsBadge } from "./fps-badge";
import { GalleryHelp } from "./gallery-help";
import { GalleryMap, type MapHandle } from "./gallery-map";
import { PaintingPanel } from "./painting-panel";
import { TouchStick } from "./touch-stick";
import { useImmersive } from "./use-immersive";

const GalleryScene = dynamic(() => import("./gallery-scene"), { ssr: false });

const LOOK_SPEED = 0.005;

function hasWebGl(): boolean {
  try {
    const canvas = document.createElement("canvas");
    return Boolean(canvas.getContext("webgl2") ?? canvas.getContext("webgl"));
  } catch {
    return false;
  }
}

export function VirtualGallery({ gallery }: { gallery: Gallery }) {
  const controls = useRef<ControlState>(createControls());
  const drag = useRef<{ id: number; x: number; y: number } | null>(null);
  const view = useRef<HTMLDivElement>(null);
  const map = useRef<MapHandle>(null);
  const position = useRef({ x: gallery.spawn.x, z: gallery.spawn.z });
  const doors = useMemo(() => gallery.rooms.slice(1).map((r) => r.x0), [gallery]);
  const onScreen = useRef(true);
  const [support, setSupport] = useState<"checking" | "yes" | "no">("checking");
  const [selected, setSelected] = useState<string | null>(null);
  const [stop, setStop] = useState(-1);
  const [showFps, setShowFps] = useState(false);
  const [room, setRoom] = useState(gallery.rooms[0]?.id ?? "");
  const byId = useMemo(() => new Map(gallery.placements.map((p) => [p.id, p])), [gallery]);
  const [help, setHelp] = useState(true);
  const [scene, setScene] = useState({ key: 0, lost: false, start: gallery.spawn });
  const yaw = useRef(gallery.spawn.yaw);
  const { immersive, enter, exit, goFullscreen } = useImmersive(view);

  useEffect(() => {
    const ok = hasWebGl();
    setSupport(ok ? "yes" : "no");
    if (ok) {
      track("virtual_gallery_opened");
      enter();
    }
    setShowFps(new URLSearchParams(window.location.search).get("fps") === "1");
  }, [enter]);

  useEffect(() => {
    if (!help) return;
    const id = window.setInterval(() => {
      if (controlsActive(controls.current)) setHelp(false);
    }, 300);
    return () => window.clearInterval(id);
  }, [help]);

  function contextLost() {
    setScene((s) => ({ ...s, lost: true }));
    window.setTimeout(
      () =>
        setScene((s) => ({
          key: s.key + 1,
          lost: false,
          start: { x: position.current.x, z: position.current.z, yaw: yaw.current },
        })),
      800,
    );
  }

  useEffect(() => {
    const node = view.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        onScreen.current = immersive || Boolean(entry && entry.intersectionRatio >= 0.5);
        if (!onScreen.current) controls.current.keys.clear();
        node.dataset.keys = onScreen.current ? "walk" : "page";
      },
      { threshold: [0, 0.5, 1] },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [support, immersive]);

  useEffect(() => {
    const keys = controls.current.keys;
    const typing = (t: EventTarget | null) => t instanceof HTMLElement && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
    const down = (e: KeyboardEvent) => {
      if (!MOVE_KEYS.has(e.code) || typing(e.target) || !onScreen.current) return;
      if (e.code.startsWith("Arrow")) e.preventDefault();
      keys.add(e.code);
      controls.current.route = [];
    };
    const up = (e: KeyboardEvent) => keys.delete(e.code);
    const clear = () => keys.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", clear);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", clear);
    };
  }, []);

  function goTo(index: number) {
    const count = gallery.tour.length;
    const next = ((index % count) + count) % count;
    const painting = byId.get(gallery.tour[next]!)!;
    walkTo(viewpointFor(painting));
    setStop(next);
    setSelected(painting.id);
    track("painting_opened_3d", { painting: painting.slug, source: "tour" });
  }

  function walkTo(target: Viewpoint) {
    controls.current.route = planRoute(position.current, target, doors);
  }

  function goToRoom(roomId: string) {
    const target = gallery.rooms.find((r) => r.id === roomId);
    if (!target) return;
    walkTo(roomEntry(target));
    setSelected(null);
  }

  function select(id: string) {
    setSelected(id);
    const picked = byId.get(id);
    if (picked) track("painting_opened_3d", { painting: picked.slug, source: "tap" });
    const index = gallery.tour.indexOf(id);
    if (index >= 0) setStop(index);
  }

  function lookStart(e: PointerEvent<HTMLDivElement>) {
    if (immersive) goFullscreen();
    drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
  }

  function lookMove(e: PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    controls.current.lookX -= (e.clientX - d.x) * LOOK_SPEED;
    controls.current.lookY -= (e.clientY - d.y) * LOOK_SPEED;
    drag.current = { ...d, x: e.clientX, y: e.clientY };
  }

  const roomTitle = gallery.rooms.find((r) => r.id === room)?.title ?? "";
  const painting = selected ? byId.get(selected) : undefined;

  if (support === "no")
    return (
      <div className="bg-canvas border p-6" role="status">
        <p>Your browser cannot show the 3D gallery.</p>
        <Link href="/gallery" className="text-sienna mt-3 inline-block underline underline-offset-4">
          Browse the paintings in the gallery instead
        </Link>
      </div>
    );

  return (
    <div>
      <div
        ref={view}
        data-immersive={immersive ? "yes" : "no"}
        className={
          immersive
            ? "fixed inset-0 z-[60] h-[100dvh] touch-none overflow-hidden bg-[#f7f3ec] select-none"
            : "relative h-[70svh] min-h-[420px] touch-none overflow-hidden bg-[#f7f3ec] select-none"
        }
        onPointerDown={lookStart}
        onPointerMove={lookMove}
        onPointerUp={() => (drag.current = null)}
        onPointerCancel={() => (drag.current = null)}
      >
        {support === "yes" && !scene.lost ? (
          <GalleryScene
            key={scene.key}
            gallery={gallery}
            controls={controls}
            start={scene.start}
            onLost={contextLost}
            onSelect={select}
            onRoom={setRoom}
            onMove={(x, z, heading) => {
              position.current = { x, z };
              yaw.current = heading;
              if (view.current) view.current.dataset.moving = controls.current.route.length > 0 ? "yes" : "no";
              map.current?.move(x, z, heading);
            }}
          />
        ) : null}
        {scene.lost ? (
          <p
            role="status"
            className="bg-canvas/90 absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-4 py-3"
          >
            Reloading the gallery
          </p>
        ) : null}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-3"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <p aria-live="polite" data-testid="room-name" className="bg-canvas/90 museum-label px-3 py-2">
            {roomTitle}
          </p>
          <div className="pointer-events-auto flex gap-2">
            <button
              type="button"
              onClick={() => setHelp(true)}
              aria-label="How to walk"
              className="bg-canvas/90 grid size-10 place-items-center text-base"
            >
              ?
            </button>
            {immersive ? (
              <button type="button" onClick={exit} className="bg-charcoal text-canvas h-10 px-4 text-sm">
                Exit full view
              </button>
            ) : (
              <button type="button" onClick={enter} className="bg-charcoal text-canvas h-10 px-4 text-sm">
                Full view
              </button>
            )}
          </div>
        </div>
        <GalleryMap gallery={gallery} room={room} onGo={goToRoom} ref={map} className="top-16 right-3" />
        <div
          className="absolute inset-x-0 bottom-0 z-10 flex items-center justify-center gap-5 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button type="button" className="gallery-step" onClick={() => goTo(stop - 1)} aria-label="Previous painting">
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M10 3 5 8l5 5" />
            </svg>
          </button>
          <TouchStick controls={controls} />
          <p className="bg-canvas/90 px-3 py-2 text-sm tabular-nums pointer-coarse:hidden">
            {stop >= 0 ? `${stop + 1} / ${gallery.tour.length}` : `${gallery.tour.length} paintings`}
          </p>
          <button type="button" className="gallery-step" onClick={() => goTo(stop + 1)} aria-label="Next painting">
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="m6 3 5 5-5 5" />
            </svg>
          </button>
        </div>
        {showFps ? <FpsBadge /> : null}
        {painting ? <PaintingPanel painting={painting} onClose={() => setSelected(null)} /> : null}
        {help && support === "yes" ? <GalleryHelp onClose={() => setHelp(false)} /> : null}
      </div>
      <p className="text-graphite mt-4 text-sm">
        <span className="pointer-coarse:hidden">Walk with W A S D or the arrow keys, drag to look around.</span>
        <span className="hidden pointer-coarse:inline">Walk with the round stick, drag to look around.</span> Tap a
        painting to see its details.
      </p>
    </div>
  );
}
