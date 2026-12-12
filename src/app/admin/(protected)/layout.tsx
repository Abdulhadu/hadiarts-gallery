import Link from "next/link";
import { requireAdmin, signOut } from "@/auth";

export const dynamic = "force-dynamic";

export default async function ProtectedLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const session = await requireAdmin();
  return (
    <>
      <div className="border-charcoal/10 mb-10 flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <nav aria-label="Studio" className="flex flex-wrap gap-6 text-sm font-medium">
          <Link href="/admin" className="hover:text-sienna">
            Overview
          </Link>
          <Link href="/admin/orders" className="hover:text-sienna">
            Orders
          </Link>
          <Link href="/admin/paintings" className="hover:text-sienna">
            Paintings
          </Link>
          <Link href="/admin/gallery" className="hover:text-sienna">
            3D gallery
          </Link>
          <Link href="/admin/prices" className="hover:text-sienna">
            Prices
          </Link>
          <Link href="/admin/shipping" className="hover:text-sienna">
            Shipping
          </Link>
        </nav>
        <p className="text-graphite text-sm">Signed in as {session.user?.email}</p>
        <form
          action={async () => {
            "use server";
            await signOut({ redirectTo: "/admin/sign-in" });
          }}
        >
          <button type="submit" className="text-sienna text-sm underline underline-offset-4">
            Sign out
          </button>
        </form>
      </div>
      {children}
    </>
  );
}
