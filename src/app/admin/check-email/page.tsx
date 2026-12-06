import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Check your email" };

export default function CheckEmailPage() {
  return (
    <section className="mx-auto max-w-md">
      <h1 className="text-page">Check your email</h1>
      <p className="text-graphite mt-3">
        If that address can open the studio, a sign-in link is on its way. The link works once and expires in 24 hours.
      </p>
      <Link href="/admin/sign-in" className="text-sienna mt-8 inline-block underline underline-offset-4">
        Use a different address
      </Link>
    </section>
  );
}
