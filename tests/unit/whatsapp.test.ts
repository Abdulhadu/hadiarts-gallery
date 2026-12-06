import { describe, expect, it } from "vitest";
import { whatsappLink } from "@/lib/whatsapp";

describe("whatsappLink", () => {
  it("builds a wa.me link with an encoded message", () => {
    expect(whatsappLink("923001234567", "Hi there & hello")).toBe(
      "https://wa.me/923001234567?text=Hi%20there%20%26%20hello",
    );
  });

  it("omits the text param when no message is given", () => {
    expect(whatsappLink("923001234567")).toBe("https://wa.me/923001234567");
  });
});
