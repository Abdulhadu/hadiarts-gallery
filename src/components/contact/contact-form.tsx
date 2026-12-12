"use client";

import { track } from "@/lib/analytics";
import { useState, useTransition } from "react";
import { sendContact } from "@/app/(site)/contact/actions";
import { inputClass } from "@/components/commission/form-ui";
import { Turnstile } from "@/components/commission/turnstile";

type Props = { siteKey: string; whatsapp: string };

const EMPTY = { name: "", email: "", orderNumber: "", message: "" };

export function ContactForm({ siteKey, whatsapp }: Props) {
  const [values, setValues] = useState(EMPTY);
  const [token, setToken] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, startTransition] = useTransition();
  const set = (key: keyof typeof EMPTY) => (event: { target: { value: string } }) =>
    setValues((v) => ({ ...v, [key]: event.target.value }));

  if (sent) {
    return (
      <div role="status" className="bg-canvas p-6">
        <p className="font-display text-2xl">Thank you, your message is with Hadi.</p>
        <p className="text-graphite mt-2">He will reply to {values.email || "your email"}.</p>
      </div>
    );
  }

  return (
    <form
      noValidate
      aria-label="Contact Hadi"
      onSubmit={(event) => {
        event.preventDefault();
        setError(null);
        startTransition(async () => {
          const result = await sendContact({ ...values, turnstile: token }).catch(() => ({
            ok: false as const,
            error: "Your message could not be sent. Check your connection and try again.",
          }));
          if (result.ok) {
            track("contact_sent");
            return setSent(true);
          }
          setError(result.error);
          setToken("");
          setAttempt((n) => n + 1);
        });
      }}
      className="space-y-5"
    >
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block font-medium">
          Your name
          <input
            value={values.name}
            onChange={set("name")}
            autoComplete="name"
            maxLength={120}
            className={inputClass}
          />
        </label>
        <label className="block font-medium">
          Email
          <input
            value={values.email}
            onChange={set("email")}
            type="email"
            autoComplete="email"
            maxLength={254}
            className={inputClass}
          />
        </label>
      </div>
      <label className="block font-medium">
        Order number <span className="text-graphite font-normal">(if you have one)</span>
        <input
          value={values.orderNumber}
          onChange={set("orderNumber")}
          placeholder="HA-2026-0001"
          maxLength={20}
          className={inputClass}
        />
      </label>
      <label className="block font-medium">
        Message
        <textarea
          value={values.message}
          onChange={set("message")}
          rows={6}
          maxLength={3000}
          className="border-charcoal/25 bg-canvas mt-2 block w-full rounded-[2px] border p-3 text-base"
        />
      </label>
      <Turnstile key={attempt} siteKey={siteKey} onToken={setToken} onError={setError} />
      {error ? (
        <p role="alert" className="text-[#a3341f]">
          {error}{" "}
          {error.includes("WhatsApp") ? (
            <a
              href={whatsapp}
              className="underline underline-offset-4"
              data-event="whatsapp_clicked"
              data-source="contact"
            >
              Open WhatsApp
            </a>
          ) : null}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending || !token}
        className="bg-charcoal text-canvas hover:bg-sienna min-h-12 w-full rounded-[2px] px-8 font-medium disabled:opacity-50 sm:w-auto"
      >
        {pending ? "Sending…" : "Send message"}
      </button>
    </form>
  );
}
