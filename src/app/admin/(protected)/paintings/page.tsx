import type { Metadata } from "next";
import Link from "next/link";
import { imageUrl } from "@/lib/cloudinary";
import { formatMoney } from "@/lib/money";
import { ORIENTATION_LABEL, orientationOf } from "@/modules/media/orientation";
import { adminCatalog, cloudinaryConfig } from "@/modules/services";

export const metadata: Metadata = { title: "Paintings" };

const STATUS_LABEL = { draft: "Draft", published: "Published", archived: "Archived" } as const;

export default async function PaintingsPage() {
  const [rows, cloud] = [await adminCatalog().listForAdmin(), cloudinaryConfig().cloudName];
  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-page">Paintings</h1>
        <Link
          href="/admin/paintings/new"
          className="bg-sienna text-canvas hover:bg-sienna-deep inline-flex min-h-11 items-center rounded-[2px] px-5 font-medium"
        >
          Add painting
        </Link>
      </div>

      {rows.length === 0 ? (
        <p className="text-graphite mt-10">No paintings yet. Add the first one to start the gallery.</p>
      ) : (
        <div className="mt-8 overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <thead className="border-charcoal/15 text-graphite border-b">
              <tr>
                <th className="py-3 pr-4 font-medium">Photo</th>
                <th className="py-3 pr-4 font-medium">Title</th>
                <th className="py-3 pr-4 font-medium">Category</th>
                <th className="py-3 pr-4 font-medium">Status</th>
                <th className="py-3 pr-4 font-medium">Price</th>
                <th className="py-3 font-medium">Photos</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-charcoal/8 border-b align-middle">
                  <td className="py-3 pr-4">
                    {row.mainImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={imageUrl(cloud, row.mainImage.cloudinaryId, 160)}
                        alt=""
                        width={row.mainImage.width}
                        height={row.mainImage.height}
                        className="h-14 w-auto max-w-20 object-contain"
                        loading="lazy"
                      />
                    ) : (
                      <span className="bg-wall block h-14 w-14" />
                    )}
                  </td>
                  <td className="py-3 pr-4">
                    <Link href={`/admin/paintings/${row.id}`} className="text-charcoal hover:text-sienna font-medium">
                      {row.title}
                    </Link>
                    {row.isFeatured ? <span className="text-gold-ink ml-2 text-xs">Featured</span> : null}
                  </td>
                  <td className="py-3 pr-4">{row.categoryName}</td>
                  <td className="py-3 pr-4">{STATUS_LABEL[row.status]}</td>
                  <td className="py-3 pr-4">
                    {row.priceCents === null ? "On request" : formatMoney(row.priceCents, row.currency)}
                  </td>
                  <td className="py-3">
                    {row.photoCount === 0
                      ? "No photos yet"
                      : `${row.photoCount} · main ${ORIENTATION_LABEL[orientationOf(row.mainImage!.width, row.mainImage!.height)].toLowerCase()}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
