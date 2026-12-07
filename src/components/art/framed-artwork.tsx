import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import type { FrameStyle } from "@/modules/catalog/display";

type Props = { frame: FrameStyle; size?: "card" | "feature"; className?: string; children: ReactNode };

export function FramedArtwork({ frame, size = "card", className, children }: Props) {
  return (
    <div
      className={cn(
        "artwork-frame",
        `artwork-frame--${frame}`,
        size === "feature" && "artwork-frame--feature",
        className,
      )}
    >
      <div className="artwork-mat">{children}</div>
    </div>
  );
}
