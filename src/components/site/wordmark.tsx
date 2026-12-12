import Link from "next/link";
import { cn } from "@/lib/cn";

export function Wordmark({ tone = "dark", className }: { tone?: "dark" | "light"; className?: string }) {
  return (
    <Link
      href="/"
      className={cn("inline-flex flex-col leading-none", tone === "dark" ? "text-charcoal" : "text-canvas", className)}
    >
      <span className="font-display text-[1.7rem] font-medium tracking-tight">HadiArts</span>
      <span
        className={cn(
          "mt-1 pl-[2px] text-[0.62rem] font-medium tracking-[0.42em] uppercase",
          tone === "dark" ? "text-gold-ink" : "text-gold",
        )}
      >
        Gallery
      </span>
      <span className="sr-only">, home</span>
    </Link>
  );
}
