import type { Metadata } from "next";
import { Wordmark } from "@/components/site/wordmark";

export const metadata: Metadata = {
  title: { default: "Studio", template: "%s | Studio" },
  robots: { index: false, follow: false },
};

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="bg-wall min-h-svh">
      <header className="border-charcoal/10 bg-canvas border-b">
        <div className="max-w-content mx-auto flex h-16 items-center px-5 md:px-8">
          <Wordmark />
        </div>
      </header>
      <main id="main" className="max-w-content mx-auto px-5 py-12 md:px-8">
        {children}
      </main>
    </div>
  );
}
