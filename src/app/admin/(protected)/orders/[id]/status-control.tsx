"use client";

import { useActionState, useState } from "react";
import { allowedMoves, statusLabel, type OrderStatus } from "@/modules/orders/order-status";
import { moveOrder, type ActionState } from "../actions";

function choose(button: HTMLButtonElement, to: OrderStatus) {
  const field = button.form?.elements.namedItem("to");
  if (field instanceof HTMLInputElement) field.value = to;
}

export function StatusControl({ id, status }: { id: string; status: OrderStatus }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(moveOrder, {});
  const [confirmCancel, setConfirmCancel] = useState(false);
  const moves = allowedMoves(status);
  const steps = moves.filter((m) => m !== "cancelled");

  if (!moves.length) {
    return (
      <p className="text-graphite text-sm">This order is {statusLabel(status).toLowerCase()}. No further changes.</p>
    );
  }

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="from" value={status} />
      <input type="hidden" name="to" defaultValue="" />
      <label className="block text-sm font-medium">
        Note <span className="text-graphite font-normal">(optional, saved in the history)</span>
        <input
          name="note"
          maxLength={500}
          className="border-charcoal/20 mt-1 block h-11 w-full rounded-[2px] border px-3 text-base font-normal"
        />
      </label>
      <div className="flex flex-wrap gap-2">
        {steps.map((to, i) => (
          <button
            key={to}
            type="submit"
            onClick={(event) => choose(event.currentTarget, to)}
            disabled={pending}
            className={
              i === 0
                ? "bg-charcoal text-canvas hover:bg-sienna min-h-11 rounded-[2px] px-4 text-sm font-medium disabled:opacity-50"
                : "border-charcoal/25 hover:border-sienna min-h-11 rounded-[2px] border px-4 text-sm disabled:opacity-50"
            }
          >
            {i === 0 ? `Move to ${statusLabel(to)}` : `Back to ${statusLabel(to)}`}
          </button>
        ))}
        {confirmCancel ? (
          <button
            type="submit"
            onClick={(event) => choose(event.currentTarget, "cancelled")}
            disabled={pending}
            className="min-h-11 rounded-[2px] bg-[#a3341f] px-4 text-sm font-medium text-white"
          >
            Yes, cancel this order
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmCancel(true)}
            className="min-h-11 px-2 text-sm text-[#a3341f] underline underline-offset-4"
          >
            Cancel order
          </button>
        )}
      </div>
      <p role="status" className={state.error ? "text-sm text-[#a3341f]" : "text-graphite text-sm"}>
        {state.error ?? state.message ?? ""}
      </p>
    </form>
  );
}
