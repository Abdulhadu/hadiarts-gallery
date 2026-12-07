import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

export const inputClass =
  "border-charcoal/25 bg-canvas focus-visible:outline-sienna mt-2 block h-12 w-full rounded-[2px] border px-3 text-base";

export function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} role="alert" className="mt-2 text-sm text-[#a3341f]">
      {message}
    </p>
  );
}

export function StepHeading({ title, intro }: { title: string; intro?: string }) {
  return (
    <div>
      <h2 tabIndex={-1} data-step-heading className="text-section outline-none">
        {title}
      </h2>
      {intro ? <p className="text-graphite mt-2 max-w-[60ch]">{intro}</p> : null}
    </div>
  );
}

type ChoiceProps = {
  name: string;
  value: string;
  checked: boolean;
  onChange: () => void;
  title: string;
  detail?: ReactNode;
  aside?: ReactNode;
};

export function ChoiceCard({ name, value, checked, onChange, title, detail, aside }: ChoiceProps) {
  return (
    <label
      className={cn(
        "border-charcoal/15 bg-canvas hover:border-sienna flex min-h-16 cursor-pointer items-center gap-4 rounded-[2px] border p-4 transition-colors",
        "has-[:focus-visible]:outline-sienna has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2",
        checked && "border-sienna bg-[#fbf3ec]",
      )}
    >
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="sr-only" />
      <span
        aria-hidden
        className={cn(
          "border-charcoal/40 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border",
          checked && "border-sienna",
        )}
      >
        {checked ? <span className="bg-sienna h-2.5 w-2.5 rounded-full" /> : null}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{title}</span>
        {detail ? <span className="text-graphite block text-sm">{detail}</span> : null}
      </span>
      {aside ? <span className="shrink-0 text-right text-sm">{aside}</span> : null}
    </label>
  );
}

export function CheckRow({
  label,
  detail,
  aside,
  ...input
}: { label: string; detail?: string; aside?: ReactNode } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="border-charcoal/15 bg-canvas hover:border-sienna has-[:focus-visible]:outline-sienna flex min-h-14 cursor-pointer items-center gap-4 rounded-[2px] border p-4 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2">
      <input type="checkbox" className="accent-sienna h-5 w-5 shrink-0" {...input} />
      <span className="min-w-0 flex-1">
        <span className="block font-medium">{label}</span>
        {detail ? <span className="text-graphite block text-sm">{detail}</span> : null}
      </span>
      {aside ? <span className="shrink-0 text-sm">{aside}</span> : null}
    </label>
  );
}
