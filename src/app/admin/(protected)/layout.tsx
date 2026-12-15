import Link from "next/link";
import { requireAdmin, signOut } from "@/auth";

export const dynamic = "force-dynamic";

export default async function ProtectedLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const session = await requireAdmin();
  return (
    <>
      <div className="border-charcoal/10 mb-10 flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <nav aria-label="Studio" className="-my-2 flex flex-wrap gap-x-5 text-sm font-medium">
          <Link href="/admin" className="hover:text-sienna inline-flex min-h-10 items-center">
            Overview
          </Link>
          <Link href="/admin/orders" className="hover:text-sienna inline-flex min-h-10 items-center">
            Orders
          </Link>
          <Link href="/admin/paintings" className="hover:text-sienna inline-flex min-h-10 items-center">
            Paintings
          </Link>
          <Link href="/admin/gallery" className="hover:text-sienna inline-flex min-h-10 items-center">
            3D gallery
          </Link>
          <Link href="/admin/prices" className="hover:text-sienna inline-flex min-h-10 items-center">
            Prices
          </Link>
          <Link href="/admin/shipping" className="hover:text-sienna inline-flex min-h-10 items-center">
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
          <button type="submit" className="text-sienna min-h-10 text-sm underline underline-offset-4">
            Sign out
          </button>
        </form>
      </div>
      {children}
    </>
  );
}
