import { describe, expect, it, vi } from "vitest";
import { sendEmail, type EmailMessage } from "@/lib/email";
import { createEmailNotifier } from "@/modules/commission/order-emails";
import type { OrderSummary } from "@/modules/commission/order-types";

const summary: OrderSummary = {
  number: "HA-2026-0007",
  typeLabel: "Pet portrait",
  sizeLabel: "16 × 20 in",
  lines: [
    { label: "16 × 20 in painting", cents: 30000 },
    { label: "1 extra figure", cents: 8000 },
  ],
  totalCents: 38000,
  notes: "Max & <Bella>",
  name: "Ayesha Khan",
  email: "ayesha@example.com",
  whatsapp: "447700900123",
  country: "GB",
  photoIds: ["hadiarts/orders/s1/p1", "hadiarts/orders/s1/p2"],
};

const cloud = { cloudName: "demo", apiKey: "k", apiSecret: "abcd" };

type Send = (message: EmailMessage) => Promise<void>;

function sentTo(send: ReturnType<typeof vi.fn<Send>>, to: string): EmailMessage {
  const call = send.mock.calls.find(([m]) => m.to === to);
  if (!call) throw new Error(`no email to ${to}`);
  return call[0];
}

function notifier(send = vi.fn<Send>(async () => undefined)) {
  return {
    send,
    notifier: createEmailNotifier({
      send,
      adminEmail: "hadi@example.com",
      cloud,
      siteUrl: "https://hadiarts.test",
      whatsappNumber: "923001234567",
    }),
  };
}

describe("order emails", () => {
  it("sends the buyer a confirmation with the number, summary and next steps, replying to Hadi", async () => {
    const { send, notifier: n } = notifier();
    await n.orderReceived(summary);
    const buyer = sentTo(send, "ayesha@example.com");
    expect(buyer.subject).toBe("Your commission request HA-2026-0007");
    expect(buyer.replyTo).toBe("hadi@example.com");
    expect(buyer.html).toContain("HA-2026-0007");
    expect(buyer.html).toContain("$380");
    expect(buyer.html).toContain("Max &amp; &lt;Bella&gt;");
    expect(buyer.text).toContain("Pet portrait");
    expect(buyer.html).not.toContain("s--");
  });

  it("alerts Hadi with private photo links, the buyer's details and a WhatsApp chat already typed", async () => {
    const { send, notifier: n } = notifier();
    await n.orderReceived(summary);
    const alert = sentTo(send, "hadi@example.com");
    expect(alert.subject).toBe("New commission HA-2026-0007: Pet portrait, 16 × 20 in");
    expect(alert.replyTo).toBe("ayesha@example.com");
    expect(alert.html).toMatch(
      /res\.cloudinary\.com\/demo\/image\/authenticated\/s--[\w-]{8}--\/c_limit,f_jpg,q_auto,w_1600\/v1\/hadiarts\/orders\/s1\/p1/,
    );
    expect(alert.html).toContain("https://wa.me/447700900123?text=");
    expect(decodeURIComponent(alert.html.match(/wa\.me\/447700900123\?text=([^"]+)/)![1]!)).toContain("HA-2026-0007");
  });

  it("says Hadi will confirm the price when the size is not priced", async () => {
    const { send, notifier: n } = notifier();
    await n.orderReceived({
      ...summary,
      totalCents: null,
      lines: summary.lines.map((l) => ({ ...l, cents: null })),
      whatsapp: null,
    });
    const buyer = sentTo(send, "ayesha@example.com");
    expect(buyer.html).toContain("Hadi will confirm the price");
    expect(buyer.html).not.toContain("$0");
    const alert = sentTo(send, "hadi@example.com");
    expect(alert.html).not.toContain("wa.me/");
  });

  it("reports a failure after trying both emails", async () => {
    const send = vi.fn<Send>(async (m) => {
      if (m.to === "ayesha@example.com") throw new Error("bounced");
    });
    const { notifier: n } = notifier(send);
    await expect(n.orderReceived(summary)).rejects.toThrow("1 of 2 order emails failed");
    expect(send).toHaveBeenCalledTimes(2);
  });
});

describe("sendEmail", () => {
  it("posts to Resend with the key and never puts the response body in the error", async () => {
    const fetcher = vi.fn(async () => new Response("bad address ayesha@example.com", { status: 422 }));
    const message = { to: "a@b.co", subject: "s", html: "<p>h</p>", text: "h" };
    await expect(sendEmail(message, { apiKey: "re_123", from: "HadiArts <x@y.z>" }, fetcher)).rejects.toThrow(
      "Resend returned 422",
    );
    const [url, init] = fetcher.mock.calls[0] as unknown as [string, { headers: Record<string, string>; body: string }];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.headers.Authorization).toBe("Bearer re_123");
    expect(JSON.parse(init.body)).toMatchObject({ from: "HadiArts <x@y.z>", to: ["a@b.co"], subject: "s" });
  });
});

describe("sendEmail attachments", () => {
  it("sends attachments as base64 with their file names", async () => {
    const fetcher = vi.fn(async () => new Response("{}", { status: 200 }));
    await sendEmail(
      {
        to: "a@b.co",
        subject: "s",
        html: "h",
        text: "h",
        attachments: [{ filename: "HA-1.pdf", content: Buffer.from("%PDF-1") }],
      },
      { apiKey: "k", from: "f@x.y" },
      fetcher,
    );
    const [, init] = fetcher.mock.calls[0] as unknown as [string, { body: string }];
    expect(JSON.parse(init.body).attachments).toEqual([
      { filename: "HA-1.pdf", content: Buffer.from("%PDF-1").toString("base64") },
    ]);
  });
});
