import Link from "next/link";
import { BeforeAfter } from "@/components/art/before-after";
import type { BeforeAfterCard } from "@/modules/catalog/gallery-page";

export function BeforeAfterSection({ pairs }: { pairs: BeforeAfterCard[] }) {
  if (pairs.length === 0) return null;
  return (
    <section aria-labelledby="before-after-title" className="border-charcoal/10 mt-12 border-y py-12">
      <h2 id="before-after-title" className="text-section">
        From photo to painting
      </h2>
      <p className="text-graphite mt-3 max-w-[60ch]">
        Each portrait starts from a photograph you send. Drag the handle to see the difference.
      </p>
      <ul className="mt-8 grid gap-10 md:grid-cols-2 lg:grid-cols-3">
        {pairs.map((pair) => (
          <li key={pair.slug}>
            <BeforeAfter title={pair.title} before={pair.before} after={pair.after} />
            <Link href={`/art/${pair.slug}`} className="font-display hover:text-sienna mt-2 block text-lg">
              {pair.title}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
