import type { Metadata } from "next";
import Link from "next/link";
import { launchProblems, launchWarnings } from "@/lib/launch-check";

export const metadata: Metadata = { title: "Overview" };

const SECTIONS = [
  { href: "/admin/orders", title: "Orders", detail: "New requests, invoices and status changes" },
  { href: "/admin/paintings", title: "Paintings", detail: "Add, edit and publish paintings and their photos" },
  { href: "/admin/gallery", title: "3D gallery", detail: "Choose the featured wall and the order of paintings" },
  { href: "/admin/prices", title: "Prices", detail: "Commission prices for each canvas size and the extras" },
  { href: "/admin/shipping", title: "Shipping", detail: "DHL Express zones and price ranges" },
];

export const dynamic = "force-dynamic";

function LaunchCheck() {
  const problems = launchProblems(process.env);
  const warnings = launchWarnings(process.env);
  return (
    <section aria-labelledby="launch-check" className="border-charcoal/15 bg-canvas mt-10 border p-5">
      <h2 id="launch-check" className="text-xl">
        Launch check
      </h2>
      {problems.length === 0 && warnings.length === 0 ? (
        <p className="mt-2 text-[#2f6b3a]">All set. Every setting the site needs is in place.</p>
      ) : null}
      {problems.length ? (
        <>
          <p className="mt-2 text-sm font-medium text-[#a3341f]">Fix before launch</p>
          <ul className="mt-1 list-disc pl-5 text-sm">
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </>
      ) : null}
      {warnings.length ? (
        <>
          <p className="text-graphite mt-3 text-sm font-medium">Good to fix</p>
          <ul className="text-graphite mt-1 list-disc pl-5 text-sm">
            {warnings.map((w) => (
              <li key={w}>{w}</li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}

export default function AdminHome() {
  return (
    <section>
      <h1 className="text-page">Studio</h1>
      <p className="text-graphite mt-3 max-w-[60ch]">Everything on the site is managed from these pages.</p>
      <ul aria-label="Studio sections" className="mt-8 grid gap-3 sm:grid-cols-2">
        {SECTIONS.map((s) => (
          <li key={s.href}>
            <Link
              href={s.href}
              className="border-charcoal/15 bg-canvas hover:border-sienna block min-h-16 rounded-[2px] border p-4"
            >
              <span className="block font-medium">{s.title}</span>
              <span className="text-graphite block text-sm">{s.detail}</span>
            </Link>
          </li>
        ))}
        <li>
          <Link
            href="/"
            className="border-charcoal/15 bg-canvas hover:border-sienna block min-h-16 rounded-[2px] border p-4"
          >
            <span className="block font-medium">View the site</span>
            <span className="text-graphite block text-sm">See the pages as buyers see them</span>
          </Link>
        </li>
      </ul>
      <LaunchCheck />
    </section>
  );
}
