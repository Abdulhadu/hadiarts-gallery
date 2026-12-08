import Link from "next/link";
import Image from "next/image";
import { categoryTiles } from "@/modules/catalog/sample-works";

export function CategoryTiles() {
  return (
    <section aria-labelledby="categories-title" className="max-w-content mx-auto px-5 py-24 md:px-8">
      <h2 id="categories-title" className="text-section md:text-page">
        What I paint
      </h2>
      <ul className="mt-12 grid gap-10 md:grid-cols-3 md:gap-8">
        {categoryTiles.map((tile) => (
          <li key={tile.href}>
            <Link href={tile.href} className="group block">
              <div className="bg-canvas p-6 transition-shadow duration-500 group-hover:shadow-[inset_0_0_0_1px_var(--color-gold)]">
                <div className="relative aspect-[4/5] overflow-hidden">
                  <Image
                    src={tile.image.src}
                    alt={tile.image.alt}
                    fill
                    sizes="(min-width: 768px) 30vw, 90vw"
                    className="object-cover"
                  />
                </div>
              </div>
              <h3 className="group-hover:text-sienna mt-5 text-2xl">{tile.title}</h3>
              <p className="text-graphite mt-2 max-w-[38ch]">{tile.text}</p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
