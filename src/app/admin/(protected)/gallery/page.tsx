import type { Metadata } from "next";
import { cloudinaryConfig, galleryLayoutService } from "@/modules/services";
import { LayoutEditor } from "./layout-editor";

export const metadata: Metadata = { title: "3D gallery order" };

export default async function GalleryLayoutPage() {
  const result = await galleryLayoutService().editor();
  return (
    <section>
      <h1 className="text-page">3D gallery order</h1>
      <p className="text-graphite mt-3 max-w-[65ch]">
        Choose which paintings hang on the featured wall in the first room, and the order of paintings in every other
        room. Visitors walk past them in this order. New paintings you publish later join the end of their room.
      </p>
      {result.ok ? (
        <LayoutEditor data={result.data} cloudName={cloudinaryConfig().cloudName} />
      ) : (
        <p role="alert" className="mt-8 text-[#a3341f]">
          The gallery order could not be loaded. Run pnpm db:migrate, then reload.
        </p>
      )}
    </section>
  );
}
