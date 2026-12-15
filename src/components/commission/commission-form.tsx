"use client";

import { track } from "@/lib/analytics";
import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { useForm, type FieldPath } from "react-hook-form";
import type { z } from "@/lib/zod";
import { placeOrder } from "@/app/(site)/commission/actions";
import type { PriceRow } from "@/modules/commission/commission-types";
import type { RateTable } from "@/modules/shipping/estimate";
import { orderInput, PHOTO_REQUIRED } from "@/modules/commission/order-schema";
import { FIGURE_TYPES, StepSize, StepType } from "./step-choices";
import { StepDetails, type Country } from "./step-details";
import { StepPhotos } from "./step-photos";
import { StepReview } from "./step-review";

export type OrderForm = z.input<typeof orderInput>;

const STEPS: { title: string; fields: FieldPath<OrderForm>[] }[] = [
  { title: "Subject", fields: ["type"] },
  { title: "Size", fields: ["sizeKey", "customWidthIn", "customHeightIn", "figures", "background", "rush"] },
  { title: "Photos", fields: ["photoSession", "photos", "notes"] },
  { title: "Details", fields: ["name", "email", "whatsapp", "country"] },
  { title: "Review", fields: [] },
];

type Props = { prices: PriceRow[]; siteKey: string; countries: Country[]; table: RateTable };

export function CommissionForm({ prices, siteKey, countries, table }: Props) {
  const [step, setStep] = useState(1);
  const started = useRef(false);
  const [reached, setReached] = useState(1);
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placed, setPlaced] = useState<string | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const form = useForm<OrderForm>({
    resolver: zodResolver(orderInput),
    mode: "onTouched",
    defaultValues: {
      idempotencyKey: "",
      photoSession: "",
      type: undefined,
      sizeKey: undefined,
      customWidthIn: undefined,
      customHeightIn: undefined,
      figures: 1,
      background: false,
      rush: false,
      notes: "",
      photos: [],
      name: "",
      email: "",
      whatsapp: "",
      country: "",
    },
  });

  useEffect(() => form.setValue("idempotencyKey", crypto.randomUUID()), [form]);

  const type = form.watch("type");
  useEffect(() => {
    if (type && !FIGURE_TYPES.includes(type)) form.setValue("figures", 1);
  }, [type, form]);

  const go = useCallback(
    (next: number) => {
      if (next === 2 && !started.current) {
        started.current = true;
        track("commission_started", { category: form.getValues("type") });
      }
      setStep(next);
      setReached((r) => Math.max(r, next));
      requestAnimationFrame(() => {
        top.current?.scrollIntoView({ block: "start", behavior: "smooth" });
        top.current
          ?.querySelector<HTMLElement>(`[data-step="${next}"] [data-step-heading]`)
          ?.focus({ preventScroll: true });
      });
    },
    [form],
  );

  async function next() {
    setError(null);
    if (step === 3 && uploading) return setError("Wait for your photos to finish uploading.");
    if (step === 3 && !form.getValues("photoSession")) return setError("Complete the security check to continue.");
    if (step === 3 && PHOTO_REQUIRED.includes(form.getValues("type")) && form.getValues("photos").length === 0) {
      form.setError("photos", { message: "Add at least one photo" });
      return;
    }
    if (await form.trigger(STEPS[step - 1]!.fields, { shouldFocus: true })) go(step + 1);
  }

  async function send() {
    if (sending) return;
    setError(null);
    setSending(true);
    const valid = await form.trigger();
    if (!valid) {
      setSending(false);
      const first = STEPS.findIndex((s) => s.fields.some((f) => form.getFieldState(f).invalid));
      setError("Some answers need another look.");
      if (first >= 0) go(first + 1);
      return;
    }
    const result = await placeOrder(form.getValues()).catch(() => ({
      ok: false as const,
      error: "Your request could not be sent. Check your connection and press Send again.",
    }));
    setSending(false);
    if (result.ok) {
      track("commission_sent", { category: form.getValues("type"), size: form.getValues("sizeKey") });
      setPlaced(result.number);
      top.current?.scrollIntoView({ block: "start" });
    } else {
      setError(result.error);
      if ("fields" in result && result.fields) {
        for (const [name, message] of Object.entries(result.fields))
          form.setError(name as FieldPath<OrderForm>, { message });
      }
    }
  }

  if (placed) {
    return (
      <div ref={top} role="status" className="bg-canvas p-8">
        <p className="museum-label">Request sent</p>
        <h2 className="text-section mt-2">Thank you. Your number is {placed}</h2>
        <p className="mt-4 max-w-[60ch]">
          A confirmation is on its way to your email. Hadi will look at your photos and reply with the final price and a
          shipping quote by email, and on WhatsApp if you gave your number.
        </p>
        <Link href="/gallery" className="text-sienna mt-6 inline-block underline underline-offset-4">
          Browse the gallery while you wait
        </Link>
      </div>
    );
  }

  return (
    <div ref={top} className="scroll-mt-28">
      <ol aria-label="Steps" className="grid grid-cols-5 gap-1.5">
        {STEPS.map((s, i) => (
          <li key={s.title}>
            <button
              type="button"
              disabled={i + 1 > reached}
              onClick={() => go(i + 1)}
              aria-current={step === i + 1 ? "step" : undefined}
              aria-label={`Step ${i + 1}: ${s.title}`}
              className="group -my-3 block w-full py-3 text-left disabled:cursor-default"
            >
              <span className={`block h-1 ${i + 1 <= step ? "bg-sienna" : "bg-charcoal/15"}`} />
              <span
                className={`mt-2 hidden text-xs sm:block ${step === i + 1 ? "text-charcoal font-medium" : "text-graphite"}`}
              >
                {s.title}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <p className="text-graphite mt-3 text-sm sm:hidden">
        Step {step} of {STEPS.length}: {STEPS[step - 1]!.title}
      </p>

      <form noValidate onSubmit={(e) => e.preventDefault()} className="mt-8">
        <div data-step="1" hidden={step !== 1}>
          <StepType form={form} />
        </div>
        <div data-step="2" hidden={step !== 2}>
          <StepSize form={form} prices={prices} />
        </div>
        <div data-step="3" hidden={step !== 3}>
          {reached >= 3 ? <StepPhotos form={form} siteKey={siteKey} onBusy={setUploading} /> : null}
        </div>
        <div data-step="4" hidden={step !== 4}>
          <StepDetails form={form} countries={countries} prices={prices} table={table} />
        </div>
        <div data-step="5" hidden={step !== 5}>
          <StepReview form={form} prices={prices} onEdit={go} />
        </div>

        {error ? (
          <p role="alert" className="mt-6 text-[#a3341f]">
            {error}
          </p>
        ) : null}

        <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:justify-between">
          {step > 1 ? (
            <button
              type="button"
              onClick={() => go(step - 1)}
              className="border-charcoal/25 hover:border-sienna min-h-12 rounded-[2px] border px-6"
            >
              Back
            </button>
          ) : (
            <span />
          )}
          {step < STEPS.length ? (
            <button
              type="button"
              onClick={() => void next()}
              className="bg-charcoal text-canvas hover:bg-sienna min-h-12 rounded-[2px] px-8 font-medium"
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              disabled={sending}
              onClick={() => void send()}
              className="bg-sienna text-canvas hover:bg-sienna-deep min-h-12 rounded-[2px] px-8 font-medium disabled:opacity-60"
            >
              {sending ? "Sending…" : "Send request"}
            </button>
          )}
        </div>
      </form>
    </div>
  );
}
