import type { Rect } from "@/modules/commission/wall-geometry";

const INK = "#1e1c1a";
export const HANDLE_CORNERS = ["nw", "ne", "sw", "se"] as const;
export type Corner = (typeof HANDLE_CORNERS)[number];

function Label({
  x,
  y,
  text,
  anchor,
  scale,
}: {
  x: number;
  y: number;
  text: string;
  anchor: "middle" | "start";
  scale: number;
}) {
  const size = 2.9 * scale;
  const width = text.length * size * 0.62 + 2.6 * scale;
  const left = anchor === "middle" ? x - width / 2 : x;
  return (
    <g>
      <rect x={left} y={y - size * 1.05} width={width} height={size * 1.5} rx={size * 0.75} fill={INK} />
      <text
        x={left + width / 2}
        y={y}
        fontSize={size}
        fill="#fff"
        textAnchor="middle"
        fontFamily="var(--font-inter), system-ui, sans-serif"
      >
        {text}
      </text>
    </g>
  );
}

function Dimensions({ rect, scale }: { rect: Rect; scale: number }) {
  const gap = 4.2 * scale;
  const tick = 1.2 * scale;
  const line = { stroke: INK, strokeWidth: 0.3 * scale };
  const top = rect.y - gap;
  const right = rect.x + rect.w + gap;
  return (
    <g aria-hidden data-testid="wall-dimensions" pointerEvents="none">
      <line x1={rect.x} y1={top} x2={rect.x + rect.w} y2={top} {...line} />
      <line x1={rect.x} y1={top - tick} x2={rect.x} y2={top + tick} {...line} />
      <line x1={rect.x + rect.w} y1={top - tick} x2={rect.x + rect.w} y2={top + tick} {...line} />
      <Label x={rect.x + rect.w / 2} y={top + 0.9 * scale} text={`${rect.w} in`} anchor="middle" scale={scale} />
      <line x1={right} y1={rect.y} x2={right} y2={rect.y + rect.h} {...line} />
      <line x1={right - tick} y1={rect.y} x2={right + tick} y2={rect.y} {...line} />
      <line x1={right - tick} y1={rect.y + rect.h} x2={right + tick} y2={rect.y + rect.h} {...line} />
      <Label
        x={right + 1.6 * scale}
        y={rect.y + rect.h / 2 + scale}
        text={`${rect.h} in`}
        anchor="start"
        scale={scale}
      />
    </g>
  );
}

export function corner(rect: Rect, c: Corner) {
  return { x: c.endsWith("w") ? rect.x : rect.x + rect.w, y: c.startsWith("n") ? rect.y : rect.y + rect.h };
}

export function opposite(rect: Rect, c: Corner) {
  return { x: c.endsWith("w") ? rect.x + rect.w : rect.x, y: c.startsWith("n") ? rect.y + rect.h : rect.y };
}

type Props = { rect: Rect | null; editing: boolean; scale: number };

export function WallCanvas({ rect, editing, scale }: Props) {
  if (!rect || rect.w <= 0 || rect.h <= 0) return null;
  const depth = Math.min(1.6, Math.max(0.8, Math.min(rect.w, rect.h) * 0.06));
  const { x, y, w, h } = rect;
  return (
    <g>
      <rect x={x + 1.4} y={y + 2} width={w} height={h} fill="#2a1d12" fillOpacity="0.32" filter="url(#ws-soft)" />
      <path d={`M${x + w} ${y} l${depth} ${depth * 0.6} v${h} l-${depth} -${depth * 0.6}z`} fill="#d6cfc2" />
      <path d={`M${x} ${y + h} l${depth} ${depth * 0.6} h${w} l-${depth} -${depth * 0.6}z`} fill="#cfc7b9" />
      <rect
        data-part="canvas"
        x={x}
        y={y}
        width={w}
        height={h}
        fill="url(#ws-weave)"
        style={{ cursor: editing ? "move" : "default" }}
      />
      <g pointerEvents="none">
        <rect x={x + 0.4} y={y + 0.4} width={w - 0.8} height={h - 0.8} fill="none" stroke="#e9e3d7" strokeWidth="0.5" />
        <rect x={x} y={y} width={w} height={h} fill="none" stroke="#cfc7b8" strokeWidth="0.18" />
      </g>
      <Dimensions rect={rect} scale={scale} />
      {editing
        ? HANDLE_CORNERS.map((c) => {
            const p = corner(rect, c);
            return (
              <circle
                key={c}
                data-corner={c}
                cx={p.x}
                cy={p.y}
                r={2.1 * scale}
                fill="#fff"
                stroke={INK}
                strokeWidth={0.5 * scale}
                style={{ cursor: c === "nw" || c === "se" ? "nwse-resize" : "nesw-resize" }}
              />
            );
          })
        : null}
    </g>
  );
}
