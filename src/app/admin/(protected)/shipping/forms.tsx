"use client";

import { useActionState } from "react";
import { PACKAGE_LABELS, PACKAGE_TYPES } from "@/modules/shipping/estimate";
import { addRate, deleteRate, deleteZone, saveZone, type ShippingState } from "./actions";

const input = "border-charcoal/20 mt-1 block h-11 w-full rounded-[2px] border px-3 text-base font-normal";
const primary =
  "bg-charcoal text-canvas hover:bg-sienna min-h-11 rounded-[2px] px-5 text-sm font-medium disabled:opacity-50";

function Status({ state }: { state: ShippingState }) {
  return (
    <p role="status" className={state.error ? "text-sm text-[#a3341f]" : "text-sm text-[#2f5a27]"}>
      {state.error ?? (state.ok ? "Saved" : "")}
    </p>
  );
}

export function ZoneForm({ zone }: { zone?: { id: string; name: string; countries: string[] } }) {
  const [state, action, pending] = useActionState<ShippingState, FormData>(saveZone, {});
  return (
    <form
      key={state.at ?? 0}
      action={action}
      aria-label={zone ? `Edit ${zone.name}` : "New zone"}
      className="grid gap-3 sm:grid-cols-[14rem_1fr_auto] sm:items-end"
    >
      {zone ? <input type="hidden" name="id" value={zone.id} /> : null}
      <label className="block text-sm font-medium">
        Zone name
        <input
          name="name"
          required
          maxLength={80}
          defaultValue={state.values?.name ?? zone?.name}
          placeholder="North America"
          className={input}
        />
      </label>
      <label className="block text-sm font-medium">
        Country codes
        <input
          name="countries"
          required
          defaultValue={state.values?.countries ?? zone?.countries.join(", ")}
          placeholder="US, CA"
          className={input}
        />
      </label>
      <button type="submit" disabled={pending} className={primary}>
        {zone ? "Save zone" : "Add zone"}
      </button>
      <div className="sm:col-span-3">
        <Status state={state} />
      </div>
    </form>
  );
}

export function RateForm({ zoneId, zoneName }: { zoneId: string; zoneName: string }) {
  const [state, action, pending] = useActionState<ShippingState, FormData>(addRate, {});
  return (
    <form
      key={state.at ?? 0}
      action={action}
      aria-label={`Add a rate to ${zoneName}`}
      className="grid grid-cols-2 gap-3 sm:grid-cols-[1fr_7rem_7rem_7rem_auto] sm:items-end"
    >
      <input type="hidden" name="zoneId" value={zoneId} />
      <label className="col-span-2 block text-sm font-medium sm:col-span-1">
        Package
        <select
          name="packageType"
          defaultValue={state.values?.packageType ?? "tube"}

          className={input}
        >
          {PACKAGE_TYPES.map((p) => (
            <option key={p} value={p}>
              {PACKAGE_LABELS[p]}
            </option>
          ))}
        </select>
      </label>
      <label className="col-span-2 block text-sm font-medium sm:col-span-1">
        Up to (cm)
        <input
          name="maxSizeCm"
          inputMode="numeric"
          required
          placeholder="80"
          defaultValue={state.values?.maxSizeCm}
          className={input}
        />
      </label>
      <label className="block text-sm font-medium">
        From $
        <input
          name="min"
          inputMode="decimal"
          required
          placeholder="45"
          defaultValue={state.values?.min}
          className={input}
        />
      </label>
      <label className="block text-sm font-medium">
        To $
        <input
          name="max"
          inputMode="decimal"
          required
          placeholder="60"
          defaultValue={state.values?.max}
          className={input}
        />
      </label>
      <button type="submit" disabled={pending} className={`${primary} col-span-2 sm:col-span-1`}>
        Add rate
      </button>
      <div className="col-span-2 sm:col-span-5">
        <Status state={state} />
      </div>
    </form>
  );
}

export function RemoveButton({ kind, id, label }: { kind: "zone" | "rate"; id: string; label: string }) {
  const [state, action, pending] = useActionState<ShippingState, FormData>(
    kind === "zone" ? deleteZone : deleteRate,
    {},
  );
  return (
    <form action={action} className="inline">
      <input type="hidden" name="id" value={id} />
      <button
        type="submit"
        disabled={pending}
        aria-label={label}
        className="min-h-11 px-2 text-sm text-[#a3341f] underline underline-offset-4"
      >
        {kind === "zone" ? "Delete zone" : "Remove"}
      </button>
      {state.error ? <span className="ml-2 text-sm text-[#a3341f]">{state.error}</span> : null}
    </form>
  );
}
