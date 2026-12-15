import { FLOOR_DEPTH_IN, SKIRTING_IN, SOFA, WALL_WIDTH_IN } from "@/modules/commission/wall-geometry";

const WIDE = { from: -260, to: WALL_WIDTH_IN + 260 };
const BOARDS = [3.5, 8, 13.5, 20, 28, 38, 50, 64, 80];
const CUSHIONS = [4.5, 30.5, 56.5];
const SEATS = [8, 30.7, 53.4];
const LEAVES: [number, number, string][] = [
  [-16, -6, "#4d6a42"],
  [-9, -17, "#5e7d4f"],
  [-1, -24, "#6f8c5c"],
  [7, -20, "#4d6a42"],
  [15, -12, "#5e7d4f"],
  [21, -4, "#6f8c5c"],
  [-13, -24, "#4d6a42"],
  [12, -27, "#5e7d4f"],
  [3, -30, "#6f8c5c"],
];

export function RoomDefs() {
  return (
    <defs>
      <filter id="ws-plaster" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" />
        <feColorMatrix values="0 0 0 0 0.45  0 0 0 0 0.4  0 0 0 0 0.33  0 0 0 0.07 0" />
      </filter>
      <filter id="ws-soft" x="-20%" y="-20%" width="140%" height="160%">
        <feGaussianBlur stdDeviation="1.1" />
      </filter>
      <filter id="ws-softer" x="-20%" y="-50%" width="140%" height="200%">
        <feGaussianBlur stdDeviation="1.6" />
      </filter>
      <linearGradient id="ws-wall" x1="0" y1="0" x2="1" y2="0.6">
        <stop offset="0" stopColor="#ede5d9" />
        <stop offset="0.55" stopColor="#e3d8c8" />
        <stop offset="1" stopColor="#d2c4b0" />
      </linearGradient>
      <radialGradient id="ws-light" cx="0.25" cy="0.35" r="0.6">
        <stop offset="0" stopColor="#fffaf0" stopOpacity="0.75" />
        <stop offset="1" stopColor="#fffaf0" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="ws-floor" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8e6a4b" />
        <stop offset="1" stopColor="#5f4430" />
      </linearGradient>
      <linearGradient id="ws-seat" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#a0a491" />
        <stop offset="1" stopColor="#7e8371" />
      </linearGradient>
      <linearGradient id="ws-back" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#959a86" />
        <stop offset="1" stopColor="#787d6b" />
      </linearGradient>
      <pattern id="ws-weave" width="0.7" height="0.7" patternUnits="userSpaceOnUse">
        <rect width="0.7" height="0.7" fill="#f5f2ea" />
        <path d="M0 0.35H0.7M0.35 0V0.7" stroke="#e2dccf" strokeWidth="0.12" />
      </pattern>
    </defs>
  );
}

function Sofa({ wallIn }: { wallIn: number }) {
  const x = (WALL_WIDTH_IN - SOFA.width) / 2;
  return (
    <g transform={`translate(${x} ${wallIn - SOFA.height})`}>
      <ellipse cx="42" cy="33" rx="45" ry="2.6" fill="#2a1d12" fillOpacity="0.35" filter="url(#ws-softer)" />
      <rect x="3" y="1" width="78" height="19" rx="5" fill="url(#ws-back)" />
      {CUSHIONS.map((cx) => (
        <g key={cx}>
          <rect x={cx} y="2.5" width="23" height="15" rx="4" fill="#8d927e" />
          <path d={`M${cx + 2} 4 Q${cx + 11.5} 2.8 ${cx + 21} 4`} stroke="#a4a894" strokeWidth="0.5" fill="none" />
        </g>
      ))}
      <rect x="-0.5" y="11" width="10" height="19" rx="4.5" fill="#838875" />
      <rect x="74.5" y="11" width="10" height="19" rx="4.5" fill="#838875" />
      <rect x="0.5" y="11" width="8" height="2.2" rx="1.1" fill="#9ba08c" />
      <rect x="75.5" y="11" width="8" height="2.2" rx="1.1" fill="#9ba08c" />
      {SEATS.map((sx) => (
        <rect key={sx} x={sx} y="17.5" width="22.6" height="9" rx="3" fill="url(#ws-seat)" />
      ))}
      <rect x="6" y="26" width="72" height="4.5" rx="1.5" fill="#6f7462" />
      <rect x="9" y="5" width="12" height="12" rx="3.5" fill="#c4875a" transform="rotate(-9 15 11)" />
      <rect x="63" y="6" width="11" height="11" rx="3.5" fill="#e2d6c2" transform="rotate(7 68 11)" />
      <path d="M7 30 l0.6 3 h1.4 l0.4 -3z M76 30 l0.6 3 h1.4 l0.4 -3z" fill="#3a2a1c" />
    </g>
  );
}

function SideTable({ wallIn }: { wallIn: number }) {
  return (
    <g transform={`translate(146 ${wallIn - 22})`}>
      <ellipse cx="7" cy="22" rx="9" ry="1.2" fill="#2a1d12" fillOpacity="0.3" filter="url(#ws-softer)" />
      <rect x="0" y="0" width="14" height="1.6" rx="0.5" fill="#6b4b33" />
      <rect x="1.5" y="1.6" width="1" height="20.4" fill="#5a3e2a" />
      <rect x="11.5" y="1.6" width="1" height="20.4" fill="#5a3e2a" />
      <path d="M4.5 0 L5.2 -8 L9 -8 L9.6 0Z" fill="#e9e0d1" />
      <path d="M3 -8 L11 -8 L9.5 -14 L4.5 -14Z" fill="#f6ecd8" stroke="#d9c7a8" strokeWidth="0.2" />
    </g>
  );
}

function Plant({ wallIn }: { wallIn: number }) {
  return (
    <g transform={`translate(26 ${wallIn - 26})`}>
      <ellipse cx="7" cy="26" rx="9" ry="1.3" fill="#2a1d12" fillOpacity="0.3" filter="url(#ws-softer)" />
      <path d="M1.5 15 L12.5 15 L11.2 26 L2.8 26Z" fill="#c9b8a1" />
      <rect x="1" y="14" width="12" height="1.4" rx="0.5" fill="#b6a48b" />
      {LEAVES.map(([dx, dy, fill]) => (
        <path
          key={`${dx}${dy}`}
          d={`M7 14.5 Q${7 + dx * 0.3} ${14 + dy * 0.6} ${7 + dx} ${12 + dy} Q${7 + dx * 0.8} ${13 + dy * 0.4} 7 14.5Z`}
          fill={fill}
        />
      ))}
    </g>
  );
}

export function Room({ wallIn }: { wallIn: number }) {
  const span = WIDE.to - WIDE.from;
  const planks = Array.from({ length: Math.ceil(span / 44) }, (_, i) => WIDE.from + i * 44);
  return (
    <g aria-hidden>
      <rect x={WIDE.from} y={-240} width={span} height={240} fill="#f3eee6" />
      <rect x={WIDE.from} y={-3} width={span} height={3} fill="#e6ddcf" />
      <rect x={WIDE.from} y={0} width={span} height={wallIn} fill="url(#ws-wall)" />
      <rect x={WIDE.from} y={0} width={span} height={wallIn} filter="url(#ws-plaster)" />
      <rect x={WIDE.from} y={0} width={span} height={wallIn} fill="url(#ws-light)" />
      <rect x={WIDE.from} y={0} width={span} height={2.5} fill="#f4efe7" />
      <rect x={WIDE.from} y={wallIn} width={span} height={FLOOR_DEPTH_IN + 400} fill="url(#ws-floor)" />
      {BOARDS.map((d, row) => (
        <g key={d} stroke="#4f3826" strokeOpacity="0.45" strokeWidth="0.2">
          <line x1={WIDE.from} y1={wallIn + d} x2={WIDE.to} y2={wallIn + d} />
          {planks.map((x) => (
            <line
              key={x}
              x1={x + (row % 2) * 22}
              y1={wallIn + (BOARDS[row - 1] ?? 0)}
              x2={x + (row % 2) * 22}
              y2={wallIn + d}
            />
          ))}
        </g>
      ))}
      <rect x={WIDE.from} y={wallIn - SKIRTING_IN} width={span} height={SKIRTING_IN} fill="#efe9df" />
      <rect x={WIDE.from} y={wallIn - 0.6} width={span} height={0.6} fill="#c9bfb0" />
      <ellipse cx="96" cy={wallIn + 11} rx="62" ry="6" fill="#c8b79e" fillOpacity="0.85" />
      <ellipse cx="96" cy={wallIn + 11} rx="58" ry="5" fill="none" stroke="#a9977d" strokeWidth="0.3" />
      <Plant wallIn={wallIn} />
      <Sofa wallIn={wallIn} />
      <SideTable wallIn={wallIn} />
    </g>
  );
}
