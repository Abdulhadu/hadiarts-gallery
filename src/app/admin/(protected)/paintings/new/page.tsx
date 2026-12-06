import type { Metadata } from "next";
import Link from "next/link";
import { adminCatalog } from "@/modules/services";
import { PaintingForm } from "../painting-form";

export const metadata: Metadata = { title: "Add painting" };

export default async function NewPaintingPage() {
  const categories = await adminCatalog().listCategories("painting");
  return (
    <section>
      <Link href="/admin/paintings" className="text-sienna text-sm underline underline-offset-4">
        All paintings
      </Link>
      <h1 className="text-page mt-4">Add painting</h1>
      <p className="text-graphite mt-2 max-w-[60ch]">
        Save the details first. Photos are added on the next screen. It stays hidden until you set it to Published.
      </p>
      <div className="mt-10">
        <PaintingForm categories={categories} />
      </div>
    </section>
  );
}
