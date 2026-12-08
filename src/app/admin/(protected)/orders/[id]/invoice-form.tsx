"use client";

import { useActionState } from "react";
import { sendInvoice, type ActionState } from "../actions";

type Props = { id: string; price: string; shipping: string; email: string; ready: boolean };

export function InvoiceForm({ id, price, shipping, email, ready }: Props) {
  const [state, action, pending] = useActionState<ActionState, FormData>(sendInvoice, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="id" value={id} />
      <div className="grid grid-cols-2 gap-3">
        <label className="block text-sm font-medium">
          Final price (USD)
          <input
            name="price"
            inputMode="decimal"
            required
            defaultValue={price}
            className="border-charcoal/20 mt-1 block h-11 w-full rounded-[2px] border px-3 text-base font-normal"
          />
        </label>
        <label className="block text-sm font-medium">
          DHL shipping
          <input
            name="shipping"
            inputMode="decimal"
            defaultValue={shipping}
            placeholder="0"
            className="border-charcoal/20 mt-1 block h-11 w-full rounded-[2px] border px-3 text-base font-normal"
          />
        </label>
      </div>
      {!ready ? (
        <p className="text-sm text-[#a3341f]">
          Add your Payoneer or bank details to .env.local (INVOICE_…) and restart to send invoices.
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending || !ready}
        className="bg-sienna text-canvas hover:bg-sienna-deep min-h-11 w-full rounded-[2px] px-4 text-sm font-medium disabled:opacity-50 sm:w-auto"
      >
        {pending ? "Sending…" : "Send invoice"}
      </button>
      <p className="text-graphite text-xs">Emails a PDF invoice to {email} and moves a New order to Quoted.</p>
      <p role="status" className={state.error ? "text-sm text-[#a3341f]" : "text-sm text-[#2f5a27]"}>
        {state.error ?? state.message ?? ""}
      </p>
    </form>
  );
}
