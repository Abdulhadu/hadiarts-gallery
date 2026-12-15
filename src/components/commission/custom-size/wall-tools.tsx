"use client";

import { forwardRef } from "react";
import { cn } from "@/lib/cn";
import type { SizeUnit } from "@/modules/commission/custom-size";
import type { SizePreset } from "@/modules/commission/size-presets";

export type Mode = "type" | "draw" | "ready";

const MODES: { key: Mode; label: string }[] = [
  { key: "type", label: "Type size" },
  { key: "draw", label: "Draw" },
  { key: "ready", label: "Ready sizes" },
];

const field =
  "mt-1 block h-11 w-full rounded-[6px] border border-charcoal/25 bg-white px-3 text-base text-charcoal focus-visible:outline-sienna";
const chip = "min-h-9 rounded-[6px] border px-3 text-sm transition-colors";

export type Readout = { size: string; detail: string; price: string; error: string | null };

type Props = {
  mode: Mode;
  onMode: (mode: Mode) => void;
  text: { w: string; h: string };
  onText: (key: "w" | "h", value: string) => void;
  unit: SizeUnit;
  onUnit: (unit: SizeUnit) => void;
  paper: SizePreset[];
  canvases: SizePreset[];
  current: { w: number; h: number } | null;
  onPreset: (preset: SizePreset) => void;
  onRedraw: () => void;
  readout: Readout;
  onApply: () => void;
};

function Presets({
  title,
  items,
  current,
  onPick,
}: {
  title: string;
  items: SizePreset[];
  current: Props["current"];
  onPick: (p: SizePreset) => void;
}) {
  return (
    <div>
      <p className="text-graphite text-xs">{title}</p>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {items.map((p) => {
          const on = current?.w === p.w && current.h === p.h;
          return (
            <button
              key={p.label}
              type="button"
              aria-pressed={on}
              onClick={() => onPick(p)}
              className={cn(
                chip,
                on
                  ? "border-charcoal bg-charcoal text-white"
                  : "border-charcoal/20 text-charcoal hover:border-charcoal/50 bg-white",
              )}
            >
              {p.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export const WallTools = forwardRef<HTMLDivElement, Props>(function WallTools(props, ref) {
  const { mode, readout } = props;
  return (
    <div
      ref={ref}
      className="border-charcoal/10 absolute inset-x-0 bottom-0 rounded-t-[18px] border bg-[#fffdf9]/95 px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-6px_24px_rgba(30,28,26,0.12)] backdrop-blur md:inset-x-auto md:top-20 md:right-4 md:bottom-auto md:w-[300px] md:rounded-[14px] md:p-4 md:shadow-[0_8px_28px_rgba(30,28,26,0.16)]"
    >
      <div aria-hidden className="bg-charcoal/20 mx-auto mb-2 h-1 w-9 rounded-full md:hidden" />
      <div
        role="group"
        aria-label="How to set the size"
        className="grid grid-cols-3 gap-1 rounded-[9px] bg-[#ece3d6] p-1"
      >
        {MODES.map((m) => (
          <button
            key={m.key}
            type="button"
            aria-pressed={mode === m.key}
            onClick={() => props.onMode(m.key)}
            className={cn(
              "min-h-9 rounded-[7px] px-1 text-[13px] transition-colors",
              mode === m.key ? "bg-charcoal text-white" : "text-[#4a4038] hover:bg-white/60",
            )}
          >
            {m.label}
          </button>
        ))}
      </div>

      <div className="mt-3">
        {mode === "type" ? (
          <div className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
            {(["w", "h"] as const).map((key) => (
              <label key={key} className="text-graphite text-xs">
                {key === "w" ? "Width" : "Height"}
                <input
                  type="number"
                  inputMode="decimal"
                  min="1"
                  step="0.1"
                  value={props.text[key]}
                  onChange={(e) => props.onText(key, e.target.value)}
                  className={field}
                />
              </label>
            ))}
            <div
              role="group"
              aria-label="Unit"
              className="border-charcoal/25 flex h-11 overflow-hidden rounded-[6px] border"
            >
              {(["in", "cm"] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  aria-pressed={props.unit === u}
                  onClick={() => props.onUnit(u)}
                  className={cn("w-11 text-sm", props.unit === u ? "bg-charcoal text-white" : "text-charcoal bg-white")}
                >
                  {u}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {mode === "draw" ? (
          <div className="flex items-start justify-between gap-3">
            <p className="text-graphite text-sm leading-snug">
              Drag on the wall to draw your canvas. Pull a corner to resize, drag the middle to move it.
            </p>
            <button
              type="button"
              onClick={props.onRedraw}
              className={cn(chip, "border-charcoal/20 text-charcoal shrink-0 bg-white")}
            >
              Clear
            </button>
          </div>
        ) : null}
        {mode === "ready" ? (
          <div className="grid gap-3">
            <Presets title="Paper sizes" items={props.paper} current={props.current} onPick={props.onPreset} />
            <Presets
              title="Canvas sizes, inches"
              items={props.canvases}
              current={props.current}
              onPick={props.onPreset}
            />
          </div>
        ) : null}
      </div>

      <div className="border-charcoal/10 mt-3 flex items-end justify-between gap-3 border-t pt-3">
        <div className="min-w-0">
          <p className="font-medium" data-testid="wall-size">
            {readout.size}
          </p>
          <p className="text-graphite text-xs">{readout.detail}</p>
        </div>
        <p className="font-display shrink-0 text-[28px] leading-none" data-testid="wall-price">
          {readout.price}
        </p>
      </div>
      <p role="status" className="mt-1 min-h-4 text-xs text-[#a3341f]">
        {readout.error ?? ""}
      </p>
      <button
        type="button"
        onClick={props.onApply}
        className="bg-sienna-deep hover:bg-charcoal mt-1 h-12 w-full rounded-[8px] text-base font-medium text-white transition-colors"
      >
        {mode === "draw" ? "Done, use this size" : "Use this size"}
      </button>
    </div>
  );
});
