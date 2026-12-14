"use client";

import { useRef, useState, type PointerEvent, type RefObject } from "react";
import type { ControlState } from "./controls";

const SIZE = 112;
const KNOB = 44;

export function TouchStick({ controls }: { controls: RefObject<ControlState> }) {
  const base = useRef<HTMLDivElement>(null);
  const [knob, setKnob] = useState({ x: 0, y: 0 });

  function move(event: PointerEvent<HTMLDivElement>) {
    if (!base.current || !base.current.hasPointerCapture(event.pointerId)) return;
    const rect = base.current.getBoundingClientRect();
    const half = SIZE / 2;
    let x = (event.clientX - rect.left - half) / half;
    let y = (event.clientY - rect.top - half) / half;
    const length = Math.hypot(x, y);
    if (length > 1) {
      x /= length;
      y /= length;
    }
    controls.current.stickX = x;
    controls.current.stickY = y;
    controls.current.route = [];
    setKnob({ x, y });
  }

  function release() {
    controls.current.stickX = 0;
    controls.current.stickY = 0;
    setKnob({ x: 0, y: 0 });
  }

  return (
    <div
      ref={base}
      data-testid="touch-stick"
      aria-hidden="true"
      className="relative hidden shrink-0 touch-none rounded-full border border-white/60 bg-black/30 backdrop-blur-sm pointer-coarse:block"
      style={{ width: SIZE, height: SIZE }}
      onPointerDown={(e) => {
        e.stopPropagation();
        e.currentTarget.setPointerCapture(e.pointerId);
        move(e);
      }}
      onPointerMove={move}
      onPointerUp={release}
      onPointerCancel={release}
    >
      <span
        className="absolute rounded-full bg-white/85"
        style={{
          width: KNOB,
          height: KNOB,
          left: SIZE / 2 - KNOB / 2 + (knob.x * (SIZE - KNOB)) / 2,
          top: SIZE / 2 - KNOB / 2 + (knob.y * (SIZE - KNOB)) / 2,
        }}
      />
    </div>
  );
}
