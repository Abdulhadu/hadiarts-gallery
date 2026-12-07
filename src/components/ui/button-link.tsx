import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/cn";

type Variant = "primary" | "ghost-light" | "ghost-dark";

const variants: Record<Variant, string> = {
  primary: "bg-sienna text-canvas hover:bg-sienna-deep",
  "ghost-light": "border border-canvas/40 text-canvas hover:border-gold hover:text-gold",
  "ghost-dark": "border border-charcoal/25 text-charcoal hover:border-sienna hover:text-sienna",
};

type Props = ComponentProps<typeof Link> & { variant?: Variant };

export function ButtonLink({ variant = "primary", className, ...props }: Props) {
  return (
    <Link
      className={cn(
        "inline-flex min-h-12 items-center justify-center rounded-[2px] px-6 text-center text-[0.95rem] font-medium tracking-wide transition-colors duration-300",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
