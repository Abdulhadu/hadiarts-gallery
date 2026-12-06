import type { ReactNode } from "react";

export const inputClass =
  "mt-2 block h-11 w-full rounded-[2px] border border-charcoal/20 bg-canvas px-3 focus:border-sienna aria-[invalid=true]:border-[#a3341f]";

type Props = { id: string; label: string; error?: string; hint?: string; children: ReactNode; className?: string };

export function Field({ id, label, error, hint, children, className }: Props) {
  return (
    <div className={className}>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      {children}
      {hint && !error ? <p className="text-graphite mt-1 text-xs">{hint}</p> : null}
      {error ? (
        <p id={`${id}-error`} className="mt-1 text-sm text-[#a3341f]">
          {error}
        </p>
      ) : null}
    </div>
  );
}
