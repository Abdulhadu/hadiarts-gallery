import { beforeEach, describe, expect, it, vi } from "vitest";

const submit = vi.hoisted(() => vi.fn());
const allow = vi.hoisted(() => vi.fn(async () => true));

vi.mock("@/modules/security/request-guard", () => ({ allowRequest: allow, requestIp: async () => "203.0.113.9" }));
vi.mock("@/modules/services", () => ({ contactService: () => ({ submit }) }));

describe("contact action", () => {
  beforeEach(() => vi.clearAllMocks());

  it("stops one visitor from sending many messages in a row", async () => {
    const { sendContact } = await import("@/app/(site)/contact/actions");
    allow.mockResolvedValueOnce(false);
    expect(await sendContact({})).toEqual({ ok: false, error: expect.stringMatching(/too many/i) });
    expect(submit).not.toHaveBeenCalled();
    expect(allow).toHaveBeenCalledWith("contact", "203.0.113.9");
  });

  it("passes the message on while under the limit", async () => {
    const { sendContact } = await import("@/app/(site)/contact/actions");
    submit.mockResolvedValueOnce({ ok: true, data: undefined });
    expect(await sendContact({ a: 1 })).toEqual({ ok: true });
    expect(submit).toHaveBeenCalledWith({ a: 1 });
  });
});
