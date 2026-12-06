import type { Metadata } from "next";
import { SignInForm } from "./sign-in-form";

export const metadata: Metadata = { title: "Sign in" };

const errors: Record<string, string> = {
  Verification: "That link has expired or was already used. Ask for a new one.",
  AccessDenied: "This address cannot open the studio.",
};

export default async function SignInPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  const message = error ? (errors[error] ?? "Sign-in failed. Try again.") : null;
  return (
    <section className="mx-auto max-w-md">
      <h1 className="text-page">Studio sign-in</h1>
      <p className="text-graphite mt-3">Enter the studio email address and we will send you a one-time sign-in link.</p>
      {message ? (
        <p role="alert" className="bg-canvas mt-6 border-l-2 border-[#a3341f] px-4 py-3 text-sm">
          {message}
        </p>
      ) : null}
      <SignInForm />
    </section>
  );
}
