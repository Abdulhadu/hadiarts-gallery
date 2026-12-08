import { describe, expect, it } from "vitest";
import { orderChatLink } from "@/modules/orders/order-chat";

const base = {
  number: "HA-2026-0003",
  customerName: "Ayesha",
  whatsapp: "447700900123",
  selections: { type: "pet", sizeKey: "16x20", figures: 2, estimateCents: 38000 },
  quotedCents: null,
  shippingCents: null,
  currency: "USD",
};

describe("WhatsApp chat for an order", () => {
  it("opens a chat with the buyer and the summary typed", () => {
    const link = orderChatLink(base)!;
    expect(link.startsWith("https://wa.me/447700900123?text=")).toBe(true);
    const text = decodeURIComponent(link.split("text=")[1]!);
    expect(text).toContain("HA-2026-0003");
    expect(text).toContain("Pet portrait, 16 × 20 in, 2 figures");
    expect(text).toContain("Estimate: $380");
  });

  it("uses the final price and shipping once quoted", () => {
    const text = decodeURIComponent(
      orderChatLink({ ...base, quotedCents: 45000, shippingCents: 6500 })!.split("text=")[1]!,
    );
    expect(text).toContain("Price: $450 + shipping $65 = $515");
    expect(text).not.toContain("Estimate");
  });

  it("returns nothing when the buyer gave no WhatsApp number", () => {
    expect(orderChatLink({ ...base, whatsapp: null })).toBeNull();
  });
});
