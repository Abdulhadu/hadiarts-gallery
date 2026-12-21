import type { Metadata } from "next";
import Link from "next/link";
import { VirtualGallery } from "@/components/gallery3d/virtual-gallery";
import { loadGallery3d } from "./load-gallery";

export const revalidate = 86400;

export const metadata: Metadata = {
  alternates: { canonical: "/virtual-gallery" },
  title: "Virtual gallery",
  description: "Walk through Hadi's oil paintings in 3D, each hung at its real size.",
};

export default async function VirtualGalleryPage() {
  const gallery = await loadGallery3d();
  const rooms = gallery.rooms
    .map((room) => ({ room, paintings: gallery.placements.filter((p) => p.roomId === room.id) }))
    .filter((r) => r.paintings.length > 0);
  return (
    <section className="max-w-content mx-auto px-5 py-10 md:px-8 md:py-14">
      <h1 className="text-page md:text-hero">Virtual gallery</h1>
      <p className="text-graphite mt-4 max-w-[60ch]">
        Walk through the paintings in 3D. Each one hangs at its real size, so you can judge how big it is.
      </p>
      <div className="mt-8">
        {gallery.placements.length > 0 ? (
          <VirtualGallery gallery={gallery} />
        ) : (
          <p className="bg-canvas border p-6" role="status">
            The paintings are being hung. Meanwhile,{" "}
            <Link href="/gallery" className="text-sienna underline underline-offset-4">
              browse the gallery
            </Link>
            .
          </p>
        )}
      </div>
      {rooms.length > 0 ? (
        <nav aria-labelledby="in-gallery" className="mt-14">
          <h2 id="in-gallery" className="text-section">
            In this gallery
          </h2>
          <div className="mt-6 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {rooms.map(({ room, paintings }) => (
              <div key={room.id}>
                <h3 className="text-xl">{room.title}</h3>
                <ul className="text-graphite mt-3 space-y-2">
                  {paintings.map((p) => (
                    <li key={p.id}>
                      <Link href={p.href} className="hover:text-sienna underline-offset-4 hover:underline">
                        {p.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </nav>
      ) : null}
    </section>
  );
}
