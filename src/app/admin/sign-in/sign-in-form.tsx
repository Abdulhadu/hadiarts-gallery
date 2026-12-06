"use client";

import { useActionState } from "react";
import { requestSignInLink, type SignInState } from "./actions";

const initial: SignInState = {};

export function SignInForm() {
  const [state, action, pending] = useActionState(requestSignInLink, initial);
  return (
    <form action={action} className="mt-8 space-y-4" noValidate>
      <div>
        <label htmlFor="email" className="block text-sm font-medium">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          aria-invalid={Boolean(state.error)}
          aria-describedby={state.error ? "email-error" : undefined}
          className="border-charcoal/20 bg-canvas focus:border-sienna mt-2 block h-12 w-full rounded-[2px] border px-4"
        />
        {state.error ? (
          <p id="email-error" role="alert" className="mt-2 text-sm text-[#a3341f]">
            {state.error}
          </p>
        ) : null}
      </div>
      <button
        type="submit"
        disabled={pending}
        className="bg-sienna text-canvas hover:bg-sienna-deep inline-flex min-h-12 w-full items-center justify-center rounded-[2px] px-6 font-medium transition-colors disabled:opacity-60"
      >
        {pending ? "Sending…" : "Send sign-in link"}
      </button>
    </form>
  );
}
