import { cn } from "@/lib/cn";

export type CanvasPalette = readonly [string, string, string, string];

type Props = {
  palette: CanvasPalette;
  ratio: number;
  label: string;
  className?: string;
};

export function PlaceholderCanvas({ palette, ratio, label, className }: Props) {
  const [base, a, b, c] = palette;
  return (
    <div
      role="img"
      aria-label={label}
      className={cn("relative w-full overflow-hidden shadow-[0_18px_40px_-18px_rgb(0_0_0/0.55)]", className)}
      style={{
        aspectRatio: String(ratio),
        background: `radial-gradient(60% 45% at 30% 35%, ${a}, transparent 70%), radial-gradient(50% 60% at 75% 70%, ${b}, transparent 72%), radial-gradient(35% 30% at 60% 25%, ${c}, transparent 70%), ${base}`,
      }}
    >
      <div
        aria-hidden
        className="absolute inset-0 opacity-25 mix-blend-overlay"
        style={{
          backgroundImage:
            "repeating-linear-gradient(115deg, rgb(255 255 255 / 0.18) 0 2px, transparent 2px 7px), repeating-linear-gradient(25deg, rgb(0 0 0 / 0.2) 0 1px, transparent 1px 9px)",
        }}
      />
    </div>
  );
}
