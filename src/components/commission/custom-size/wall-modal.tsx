"use client";

import { useEffect, useRef, useState } from "react";
import type { PriceRow } from "@/modules/commission/commission-types";
import { cmFrom, inchesFrom, type SizeUnit } from "@/modules/commission/custom-size";
import { canvasSizes, PAPER_SIZES, type SizePreset } from "@/modules/commission/size-presets";
import { readoutFor, type Size } from "@/modules/commission/wall-readout";
import { defaultPlacement, moveRect, WALL_FEET, wallInches, type Rect } from "@/modules/commission/wall-geometry";
import { useBox } from "./use-box";
import { WallScene } from "./wall-scene";
import { WallTools, type Mode } from "./wall-tools";

type Props = {
  rows: PriceRow[];
  initial: Size | null;
  unit: SizeUnit;
  onApply: (size: Size, unit: SizeUnit) => void;
  onClose: () => void;
};

const show = (inches: number | undefined, unit: SizeUnit) =>
  inches === undefined ? "" : String(unit === "cm" ? cmFrom(inches) : inches);

const START: Size = { w: 24, h: 30 };

export function WallModal({ rows, initial, unit: startUnit, onApply, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  const toolsBox = useBox(tools);
  const shellBox = useBox(dialog);
  const [feet, setFeet] = useState<number>(WALL_FEET.initial);
  const wallIn = wallInches(feet);
  const [mode, setMode] = useState<Mode>("type");
  const [unit, setUnit] = useState<SizeUnit>(startUnit);
  const first = initial ?? START;
  const [size, setSize] = useState<Size | null>(first);
  const [text, setText] = useState({ w: show(first.w, startUnit), h: show(first.h, startUnit) });
  const [rect, setRect] = useState<Rect | null>(() => defaultPlacement(first.w, first.h, wallIn));

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    el.showModal();
    const html = document.documentElement;
    const before = html.style.overflow;
    html.style.overflow = "hidden";
    return () => {
      html.style.overflow = before;
    };
  }, []);

  function place(next: Size | null) {
    setSize(next);
    setRect(next ? defaultPlacement(next.w, next.h, wallIn) : null);
  }

  function choose(next: Size) {
    place(next);
    setText({ w: show(next.w, unit), h: show(next.h, unit) });
  }

  function typed(key: "w" | "h", value: string) {
    const nextText = { ...text, [key]: value };
    setText(nextText);
    const parse = (v: string) => (v !== "" && Number(v) > 0 ? inchesFrom(Number(v), unit) : undefined);
    const otherKey = key === "w" ? "h" : "w";
    const edited = parse(value);
    const other = size?.[otherKey] ?? parse(nextText[otherKey]);
    if (edited === undefined || other === undefined) return place(null);
    place(key === "w" ? { w: edited, h: other } : { w: other, h: edited });
  }

  function changeUnit(next: SizeUnit) {
    setUnit(next);
    setText({ w: show(size?.w, next), h: show(size?.h, next) });
  }

  function drawn(next: Rect) {
    setRect(next);
    const valid = next.w > 0 && next.h > 0;
    setSize(valid ? { w: next.w, h: next.h } : null);
    setText(valid ? { w: show(next.w, unit), h: show(next.h, unit) } : { w: "", h: "" });
  }

  function changeFeet(value: number) {
    if (!(value >= WALL_FEET.min && value <= WALL_FEET.max)) return;
    setFeet(value);
    const tall = wallInches(value);
    if (!rect || rect.w <= 0) return;
    setRect(
      mode === "draw"
        ? moveRect(rect, { x: rect.x, y: rect.y }, { x: 0, y: 0 }, tall)
        : defaultPlacement(rect.w, rect.h, tall),
    );
  }

  const readout = readoutFor(size, rows);

  function apply() {
    if (!size || readout.error) return;
    onApply(size, unit);
    dialog.current?.close();
  }

  const wide = shellBox.w >= 768;
  const inset = wide ? { top: 76, right: 332, bottom: 0 } : { top: 124, right: 0, bottom: toolsBox.h };
  const picked = (p: SizePreset) => choose({ w: p.w, h: p.h });

  return (
    <dialog
      ref={dialog}
      aria-labelledby="wall-title"
      onClose={onClose}
      className="m-0 h-dvh max-h-none w-screen max-w-none overflow-hidden bg-transparent p-0 backdrop:bg-[#1e1c1a]/70 md:m-auto md:h-[94dvh] md:w-[96vw] md:rounded-[16px]"
    >
      <div className="relative h-full w-full overflow-hidden md:rounded-[16px]">
        <WallScene
          wallIn={wallIn}
          wallFeet={feet}
          rect={rect}
          drawing={mode === "draw"}
          inset={inset}
          onChange={drawn}
        />

        <div className="border-charcoal/10 absolute top-3 right-3 left-3 flex items-center justify-between gap-3 rounded-[14px] border bg-[#fffdf9]/95 py-2 pr-2 pl-4 backdrop-blur md:right-4 md:left-4">
          <div className="min-w-0">
            <h2 id="wall-title" className="font-display text-[22px] leading-tight">
              See it on your wall
            </h2>
            <p className="text-graphite truncate text-xs">
              {mode === "draw" ? "Drag on the wall to draw your canvas." : "True sizes, next to an 84 in sofa."}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close"
            onClick={() => dialog.current?.close()}
            className="bg-charcoal hover:bg-sienna-deep flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white"
          >
            <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <label className="border-charcoal/10 text-charcoal absolute top-[76px] left-3 flex items-center gap-2 rounded-[10px] border bg-[#fffdf9]/95 px-3 py-1.5 text-xs backdrop-blur md:top-auto md:bottom-4 md:left-4">
          Wall height
          <input
            type="number"
            min={WALL_FEET.min}
            max={WALL_FEET.max}
            step="0.5"
            defaultValue={WALL_FEET.initial}
            onChange={(e) => changeFeet(Number(e.target.value))}
            className="border-charcoal/25 h-8 w-16 rounded-[6px] border bg-white px-2 text-sm"
          />
          ft
        </label>

        <WallTools
          ref={tools}
          mode={mode}
          onMode={setMode}
          text={text}
          onText={typed}
          unit={unit}
          onUnit={changeUnit}
          paper={PAPER_SIZES}
          canvases={canvasSizes(rows)}
          current={size}
          onPreset={picked}
          onRedraw={() => drawn({ x: 0, y: 0, w: 0, h: 0 })}
          readout={readout}
          onApply={apply}
        />
      </div>
    </dialog>
  );
}
