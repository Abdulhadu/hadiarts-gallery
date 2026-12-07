import type { CSSProperties } from "react";

type Placement = { left: string; width: string; height: string };

const FABRIC = "linear-gradient(180deg, #5d7174 0%, #4c5f62 55%, #3f4f52 100%)";
const CUSHION = "linear-gradient(180deg, #6b8084 0%, #56696c 70%, #4b5d60 100%)";
const SEAT = "linear-gradient(180deg, #73888b 0%, #5a6e71 60%, #4e6164 100%)";

function box(style: CSSProperties, className = "") {
  return <div className={`absolute ${className}`} style={style} />;
}

export function Sofa({ left, width, height }: Placement) {
  return (
    <div aria-hidden className="absolute bottom-0" style={{ left, width, height }}>
      <div className="absolute inset-x-[3%] -bottom-[2%] h-[10%] rounded-[50%] bg-black/25 blur-[6px]" />
      {box({ left: "7%", bottom: 0, width: "2.2%", height: "9%", background: "#2b211b" }, "rounded-b-sm")}
      {box({ right: "7%", bottom: 0, width: "2.2%", height: "9%", background: "#2b211b" }, "rounded-b-sm")}
      {box(
        { left: "8%", right: "8%", bottom: "8%", height: "92%", background: FABRIC },
        "rounded-t-[18px] shadow-[inset_0_6px_10px_-6px_rgb(255_255_255/0.25)]",
      )}
      {[0, 1, 2].map((i) =>
        box(
          { left: `${12 + i * 25.5}%`, width: "25%", bottom: "46%", height: "44%", background: CUSHION },
          "rounded-[14px] shadow-[inset_0_-8px_12px_-8px_rgb(0_0_0/0.35),0_2px_4px_rgb(0_0_0/0.15)]",
        ),
      )}
      {[0, 1, 2].map((i) =>
        box(
          { left: `${12 + i * 25.5}%`, width: "25%", bottom: "28%", height: "20%", background: SEAT },
          "rounded-[10px] shadow-[inset_0_5px_6px_-4px_rgb(255_255_255/0.3),0_3px_5px_rgb(0_0_0/0.2)]",
        ),
      )}
      {box(
        { left: 0, width: "11%", bottom: "8%", height: "62%", background: FABRIC },
        "rounded-t-[22px] shadow-[inset_-6px_0_10px_-6px_rgb(0_0_0/0.35)]",
      )}
      {box(
        { right: 0, width: "11%", bottom: "8%", height: "62%", background: FABRIC },
        "rounded-t-[22px] shadow-[inset_6px_0_10px_-6px_rgb(0_0_0/0.35)]",
      )}
    </div>
  );
}

export function FloorLamp({ left, width, height }: Placement) {
  return (
    <div aria-hidden className="absolute bottom-0" style={{ left, width, height }}>
      <div className="absolute inset-x-0 top-0 h-[22%] bg-gradient-to-b from-[#f6efe1] to-[#e2d6bf] shadow-md [clip-path:polygon(18%_0,82%_0,100%_100%,0_100%)]" />
      <div className="absolute top-[22%] left-1/2 h-[46%] w-[60%] -translate-x-1/2 bg-[radial-gradient(ellipse_at_top,rgb(255_236_190/0.45),transparent_70%)]" />
      <div className="absolute top-[22%] bottom-[2%] left-1/2 w-[3px] -translate-x-1/2 bg-[#2f2a25]" />
      <div className="absolute bottom-0 left-1/2 h-[2%] w-[45%] -translate-x-1/2 rounded-[50%] bg-[#2f2a25]" />
    </div>
  );
}

export function Plant({ left, width, height }: Placement) {
  return (
    <div aria-hidden className="absolute bottom-0" style={{ left, width, height }}>
      {[
        ["-28deg", "8%"],
        ["-10deg", "22%"],
        ["12deg", "36%"],
        ["30deg", "50%"],
        ["-4deg", "30%"],
      ].map(([rotate, x], i) => (
        <div
          key={i}
          className="absolute bottom-[30%] h-[62%] w-[42%] origin-bottom rounded-[100%_0] bg-gradient-to-br from-[#6f8f5a] to-[#3f5d36]"
          style={{ left: x, transform: `rotate(${rotate})` }}
        />
      ))}
      <div className="absolute inset-x-[14%] bottom-0 h-[32%] rounded-b-[30%] bg-gradient-to-b from-[#c9b79d] to-[#a8916f] shadow-[0_4px_8px_-2px_rgb(0_0_0/0.3)]" />
    </div>
  );
}

export function Floor() {
  return (
    <div aria-hidden className="relative aspect-[6/1] w-full overflow-hidden">
      <div
        className="absolute inset-0"
        style={{
          background:
            "repeating-linear-gradient(90deg, rgb(0 0 0 / 0.07) 0 1px, transparent 1px 16.6%), linear-gradient(180deg, #9c7b58 0%, #b08d68 40%, #c4a27c 100%)",
        }}
      />
      <div className="absolute inset-x-[12%] top-[10%] h-[70%] rounded-[3px] bg-[#e9e0cf] shadow-[0_2px_6px_rgb(0_0_0/0.18)]">
        <div className="absolute inset-[8%] border border-[#cdbfa6]" />
      </div>
    </div>
  );
}
