"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  CEILING_GAP_IN,
  SKIRTING_IN,
  moveRect,
  rectFromPoints,
  viewFor,
  type Inset,
  type Point,
  type Rect,
} from "@/modules/commission/wall-geometry";
import { Room, RoomDefs } from "./room-art";
import { opposite, WallCanvas, type Corner } from "./wall-canvas";

const LABEL_PX = 12;

type Drag = { kind: "draw"; anchor: Point } | { kind: "move"; grab: Point };

type Props = {
  wallIn: number;
  wallFeet: number;
  rect: Rect | null;
  drawing: boolean;
  inset: Inset;
  onChange: (rect: Rect) => void;
};

export function WallScene({ wallIn, wallFeet, rect, drawing, inset, onChange }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<Drag | null>(null);
  const [size, setSize] = useState({ w: 1000, h: 640 });

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setSize({ w: entry.contentRect.width, h: entry.contentRect.height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const view = viewFor(size, wallIn, rect?.w ?? 0, inset);
  const scale = (LABEL_PX * view.k) / 2.9;

  function toWall(event: PointerEvent): Point {
    const bounds = svg.current!.getBoundingClientRect();
    return {
      x: view.x + ((event.clientX - bounds.left) / bounds.width) * view.w,
      y: view.y + ((event.clientY - bounds.top) / bounds.height) * view.h,
    };
  }

  function down(event: PointerEvent<SVGSVGElement>) {
    if (!drawing) return;
    const p = toWall(event);
    const target = event.target as SVGElement;
    const handle = target.dataset.corner as Corner | undefined;
    if (handle && rect) drag.current = { kind: "draw", anchor: opposite(rect, handle) };
    else if (target.dataset.part === "canvas" && rect)
      drag.current = { kind: "move", grab: { x: p.x - rect.x, y: p.y - rect.y } };
    else if (p.y >= CEILING_GAP_IN && p.y <= wallIn - SKIRTING_IN) drag.current = { kind: "draw", anchor: p };
    else return;
    event.currentTarget.setPointerCapture(event.pointerId);
    event.preventDefault();
  }

  function move(event: PointerEvent<SVGSVGElement>) {
    const current = drag.current;
    if (!current) return;
    const p = toWall(event);
    if (current.kind === "move" && rect) onChange(moveRect(rect, p, current.grab, wallIn));
    if (current.kind === "draw") onChange(rectFromPoints(current.anchor, p, wallIn));
  }

  function up() {
    drag.current = null;
  }

  return (
    <div ref={box} className="absolute inset-0 overflow-hidden bg-[#e8dfd2]">
      <svg
        ref={svg}
        role="img"
        aria-label={rect ? `Wall preview: a ${rect.w} by ${rect.h} inch canvas above an 84 inch sofa` : "Wall preview"}
        viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`}
        preserveAspectRatio="none"
        className={`block h-full w-full select-none ${drawing ? "cursor-crosshair touch-none" : ""}`}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        data-testid="wall-scene"
      >
        <RoomDefs />
        <Room wallIn={wallIn} />
        <g aria-hidden>
          <line
            x1={view.x + 4 * scale}
            y1="0"
            x2={view.x + 4 * scale}
            y2={wallIn}
            stroke="#6b655e"
            strokeWidth={0.3 * scale}
          />
          <text
            x={view.x + 2.4 * scale}
            y={wallIn / 2}
            fontSize={2.6 * scale}
            fill="#4b453f"
            textAnchor="middle"
            transform={`rotate(-90 ${view.x + 2.4 * scale} ${wallIn / 2})`}
            fontFamily="var(--font-inter), system-ui, sans-serif"
          >
            {`${wallFeet} ft · ${Math.round(wallFeet * 30.48)} cm, floor to ceiling`}
          </text>
        </g>
        <WallCanvas rect={rect} editing={drawing} scale={scale} />
      </svg>
    </div>
  );
}
