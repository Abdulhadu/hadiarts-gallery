import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { site } from "@/lib/site";
import { PORTRAIT_SLIDE } from "@/modules/catalog/hero-selection";
import { faqItems } from "@/modules/content/faq";
import { findPolicy, policySlugs } from "@/modules/content/policies";

const allText = (slug: string) => {
  const policy = findPolicy(slug);
  if (!policy) return "";
  return [policy.title, policy.intro, ...policy.sections.flatMap((s) => [s.heading, ...s.body])].join(" ");
};

describe("policies", () => {
  it("has a page for every policy link in the footer", () => {
    const linked = site.footer.filter((l) => l.href.startsWith("/policies/")).map((l) => l.href.split("/")[2]);
    expect([...policySlugs].sort()).toEqual([...linked].sort());
  });

  it("returns undefined for an unknown slug", () => {
    expect(findPolicy("cookies")).toBeUndefined();
  });

  it("states the five revisions and what they cover", () => {
    const text = allText("refunds");
    expect(text).toMatch(/5 revisions/);
    expect(text).toMatch(/not covered/i);
  });

  it("states that customised paintings are not refundable", () => {
    expect(allText("refunds")).toMatch(/no refund/i);
  });

  it("states drying time and the packing video on the shipping page", () => {
    const text = allText("shipping");
    expect(text).toMatch(/7 to 10 days/);
    expect(text).toMatch(/15 days/);
    expect(text).toMatch(/packing video/i);
  });

  it("says that visits are counted without cookies and without what visitors type", () => {
    const text = allText("privacy");
    expect(text).toMatch(/Umami/);
    expect(text).not.toMatch(/Vercel/);
    expect(text).toMatch(/no cookies/i);
    expect(text).toMatch(/not what you type/i);
  });

  it("does not promise reply or delivery times nobody gave", () => {
    const text = policySlugs.map(allText).join(" ");
    expect(text).not.toMatch(/within (a|one|24|48)/i);
    expect(text).not.toMatch(/business days/i);
  });
});

describe("faq", () => {
  it("answers revisions, abstract copies, drying and refunds", () => {
    const text = faqItems.map((f) => `${f.question} ${f.answer}`).join(" ");
    expect(text).toMatch(/5 revisions/);
    expect(text).toMatch(/identical copy/i);
    expect(text).toMatch(/1 to 3 weeks/);
    expect(text).toMatch(/refund/i);
  });

  it("has unique questions", () => {
    const questions = faqItems.map((f) => f.question);
    expect(new Set(questions).size).toBe(questions.length);
  });
});

describe("site contact", () => {
  it("publishes Hadi's email", () => {
    expect(site.email).toBe("hello@hadiarts.com");
  });

  it("uses the studio address in the FAQ and policies", () => {
    const faqText = faqItems.map((f) => f.answer).join(" ");
    const policyText = JSON.stringify(policySlugs.map((s) => findPolicy(s)));
    expect(faqText).toContain("hello@hadiarts.com");
    expect(policyText).toContain("hello@hadiarts.com");
    expect(`${faqText} ${policyText}`).not.toContain("gmail.com");
  });
});

describe("hero portrait", () => {
  it("shows a real painting that exists in public/", () => {
    expect(PORTRAIT_SLIDE.image.src).toMatch(/^\/images\/.+\.webp$/);
    expect(PORTRAIT_SLIDE.image.alt.length).toBeGreaterThan(10);
    expect(existsSync(join(process.cwd(), "public", PORTRAIT_SLIDE.image.src))).toBe(true);
  });
});
