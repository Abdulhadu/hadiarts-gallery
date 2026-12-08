import { requireAdmin } from "@/auth";
import { orderAdminService } from "@/modules/services";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const { id } = await params;
  const result = await orderAdminService().invoicePdf(id);
  if (!result.ok) return new Response(result.error.message, { status: result.error.code === "NOT_FOUND" ? 404 : 500 });
  return new Response(new Uint8Array(result.data.pdf), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${result.data.filename}"`,
      "Cache-Control": "private, no-store",
    },
  });
}
