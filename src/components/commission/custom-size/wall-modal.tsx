"use client";

import { useEffect, useRef, useState } from "react";
import { formatMoney } from "@/lib/money";
import type { PriceRow } from "@/modules/commission/commission-types";
import { cmFrom, customOption, inchesFrom, matchCustomSize, type SizeUnit } from "@/modules/commission/custom-size";
import { canvasSizes, PAPER_SIZES, type SizePreset } from "@/modules/commission/size-presets";
import { defaultPlacement, WALL_FEET, wallInches, type Rect } from "@/modules/commission/wall-geometry";
import { WallScene } from "./wall-scene";
import { WallTools, type Mode, type Readout } from "./wall-tools";

type Size = { w: number; h: number };

type Props = {
  rows: PriceRow[];
  initial: Size | null;
  onApply: (size: Size) => void;
  onClose: () => void;
};

const show = (inches: number, unit: SizeUnit) => String(unit === "cm" ? cmFrom(inches) : inches);

function readoutFor(size: Size | null, rows: PriceRow[]): Readout {
  if (!size) return { size: "Draw on the wall", detail: "Or type a size", price: "—", error: null };
  const head = `${size.w} × ${size.h} in`;
  const cm = `${cmFrom(size.w)} × ${cmFrom(size.h)} cm`;
  const match = matchCustomSize(size.w, size.h, rows);
  if (match.kind === "too-small")
    return { size: head, detail: cm, price: "—", error: "The smallest size is 8 × 10 in." };
  if (match.kind === "quote")
    return { size: head, detail: `${cm} · Hadi confirms the price`, price: "Quote", error: null };
  const cents = customOption(size.w, size.h, rows)?.basePriceCents ?? null;
  if (cents === null) return { size: head, detail: `${cm} · Hadi confirms the price`, price: "Quote", error: null };
  return { size: head, detail: `${cm} · priced as ${match.label}`, price: formatMoney(cents, "USD"), error: null };
}

function useBox(ref: React.RefObject<HTMLElement | null>) {
  const [box, setBox] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry) setBox({ w: entry.contentRect.width, h: entry.contentRect.height });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref]);
  return box;
}

export function WallModal({ rows, initial, onApply, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  const toolsBox = useBox(tools);
  const shellBox = useBox(dialog);
  const [feet, setFeet] = useState<number>(WALL_FEET.initial);
  const wallIn = wallInches(feet);
  const [mode, setMode] = useState<Mode>("type");
  const [unit, setUnit] = useState<SizeUnit>("in");
  const [size, setSize] = useState<Size | null>(initial ?? { w: 24, h: 30 });
  const [text, setText] = useState(() => ({ w: show(size?.w ?? 24, "in"), h: show(size?.h ?? 30, "in") }));
  const [rect, setRect] = useState<Rect | null>(() => (size ? defaultPlacement(size.w, size.h, wallIn) : null));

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

  function place(next: Size | null, feetIn = wallIn) {
    setSize(next);
    setRect(next ? defaultPlacement(next.w, next.h, feetIn) : null);
  }

  function choose(next: Size) {
    place(next);
    setText({ w: show(next.w, unit), h: show(next.h, unit) });
  }

  function typed(key: "w" | "h", value: string) {
    const nextText = { ...text, [key]: value };
    setText(nextText);
    const w = Number(nextText.w);
    const h = Number(nextText.h);
    if (w > 0 && h > 0) place({ w: inchesFrom(w, unit), h: inchesFrom(h, unit) });
  }

  function changeUnit(next: SizeUnit) {
    setUnit(next);
    if (size) setText({ w: show(size.w, next), h: show(size.h, next) });
  }

  function drawn(next: Rect) {
    setRect(next);
    if (next.w > 0 && next.h > 0) {
      setSize({ w: next.w, h: next.h });
      setText({ w: show(next.w, unit), h: show(next.h, unit) });
    }
  }

  function changeFeet(value: number) {
    if (!(value >= WALL_FEET.min && value <= WALL_FEET.max)) return;
    setFeet(value);
    if (size && mode !== "draw") setRect(defaultPlacement(size.w, size.h, wallInches(value)));
  }

  const readout = readoutFor(size, rows);

  function apply() {
    if (!size || readout.error) return;
    if (mode === "draw") {
      setMode("type");
      return;
    }
    onApply(size);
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
          onRedraw={() => {
            setRect(null);
            setSize(null);
          }}
          readout={readout}
          onApply={apply}
        />
      </div>
    </dialog>
  );
}
