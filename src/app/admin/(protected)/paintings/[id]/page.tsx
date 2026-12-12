import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "@/lib/zod";
import { imageUrl } from "@/lib/cloudinary";
import { MAX_PHOTOS } from "@/modules/media/media-types";
import { adminCatalog, cloudinaryConfig } from "@/modules/services";
import { PaintingForm } from "../painting-form";
import { Photos } from "./photos";

export const metadata: Metadata = { title: "Edit painting" };

type Props = { params: Promise<{ id: string }>; searchParams: Promise<{ saved?: string }> };

export default async function EditPaintingPage({ params, searchParams }: Props) {
  const [{ id }, { saved }] = await Promise.all([params, searchParams]);
  if (!z.uuid().safeParse(id).success) notFound();
  const catalog = adminCatalog();
  const [painting, categories] = await Promise.all([catalog.getForEdit(id), catalog.listCategories("painting")]);
  if (!painting) notFound();
  const cloud = cloudinaryConfig().cloudName;

  return (
    <section>
      <Link href="/admin/paintings" className="text-sienna text-sm underline underline-offset-4">
        All paintings
      </Link>
      <h1 className="text-page mt-4">{painting.title}</h1>
      {saved ? (
        <p role="status" className="bg-canvas mt-4 border-l-2 border-[#3f7a4a] px-4 py-3 text-sm">
          Saved. {painting.status === "published" ? "It is live on the website." : "It is hidden until published."}
        </p>
      ) : null}

      <div className="mt-10 grid gap-14 xl:grid-cols-[minmax(0,1fr)_minmax(0,26rem)]">
        <div>
          <h2 className="text-section">Details</h2>
          <div className="mt-6">
            <PaintingForm key={painting.id} categories={categories} painting={painting} />
          </div>
        </div>
        <div>
          <h2 className="text-section">Photos</h2>
          <p className="text-graphite mt-2 text-sm">
            Up to {MAX_PHOTOS} photos. The first one is the main photo. Each keeps its own shape.
          </p>
          <Photos
            productId={painting.id}
            title={painting.title}
            images={painting.images.map((image) => ({ ...image, url: imageUrl(cloud, image.cloudinaryId, 600) }))}
          />
        </div>
      </div>
    </section>
  );
}
