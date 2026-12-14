"use client";

import { useState, type ReactNode } from "react";

export function ShowMore({ label, children }: { label: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div hidden={!open} className="contents">
        {children}
      </div>
      {open ? null : (
        <div className="mt-4 flex justify-center">
          <button
            type="button"
            onClick={() => setOpen(true)}
            className="border-charcoal/25 hover:border-sienna hover:text-sienna inline-flex min-h-12 items-center border px-6 font-medium transition-colors"
          >
            {label}
          </button>
        </div>
      )}
    </>
  );
}
