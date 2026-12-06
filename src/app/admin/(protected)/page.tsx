import type { Metadata } from "next";

export const metadata: Metadata = { title: "Overview" };

export default function AdminHome() {
  return (
    <section>
      <h1 className="text-page">Studio</h1>
      <p className="text-graphite mt-3 max-w-[60ch]">
        Paintings, categories, orders and prices will be managed here. The product screens arrive in the next part of
        milestone 3.
      </p>
    </section>
  );
}
