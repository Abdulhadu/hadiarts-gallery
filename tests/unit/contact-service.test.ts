import { describe, expect, it, vi } from "vitest";
import type { EmailMessage } from "@/lib/email";
import { logger } from "@/lib/logger";
import { createContactService } from "@/modules/contact/contact-service";

vi.mock("@/lib/logger", () => ({ logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() } }));

const valid = {
  name: "Sarah Mitchell",
  email: "sarah@example.com",
  orderNumber: "",
  message: "Hello Hadi, can you paint <b>two</b> dogs on a 24 × 36?",
  turnstile: "token",
};

function service(options: { human?: boolean; send?: (m: EmailMessage) => Promise<void> } = {}) {
  const sent: EmailMessage[] = [];
  const s = createContactService({
    adminEmail: "hadi@example.com",
    verify: async () => options.human ?? true,
    send: options.send ?? (async (m) => void sent.push(m)),
  });
  return { s, sent };
}

describe("contact form", () => {
  it("emails Hadi the message, replying to the visitor, with HTML shown as text", async () => {
    const { s, sent } = service();
    expect(await s.submit(valid)).toEqual({ ok: true, data: true });
    expect(sent[0]).toMatchObject({
      to: "hadi@example.com",
      replyTo: "sarah@example.com",
      subject: "Website message from Sarah Mitchell",
    });
    expect(sent[0]!.html).toContain("&lt;b&gt;two&lt;/b&gt;");
    expect(sent[0]!.text).toContain("can you paint <b>two</b> dogs");
  });

  it("adds the order number to the subject when given", async () => {
    const { s, sent } = service();
    await s.submit({ ...valid, orderNumber: " ha-2026-0007 " });
    expect(sent[0]!.subject).toBe("Website message from Sarah Mitchell about HA-2026-0007");
  });

  it("refuses a failed security check before anything else", async () => {
    const { s, sent } = service({ human: false });
    const result = await s.submit(valid);
    expect(!result.ok && result.error.message).toMatch(/security check/);
    expect(sent).toHaveLength(0);
  });

  it("checks every field", async () => {
    const { s } = service();
    for (const bad of [
      { name: "" },
      { email: "nope" },
      { message: "hi" },
      { message: "x".repeat(3001) },
      { orderNumber: "12345" },
    ]) {
      const result = await s.submit({ ...valid, ...bad });
      expect(!result.ok && result.error.code, JSON.stringify(bad).slice(0, 40)).toBe("VALIDATION");
    }
  });

  it("says to use WhatsApp when the email fails, and logs nothing about the visitor", async () => {
    const { s } = service({ send: async () => Promise.reject(new Error("Resend returned 500 for sarah@example.com")) });
    const result = await s.submit(valid);
    expect(!result.ok && result.error.code).toBe("UPSTREAM");
    expect(JSON.stringify(vi.mocked(logger.error).mock.calls)).not.toContain("sarah");
  });
});
