import { describe, expect, it } from "vitest";
import { findPolicy, policySlugs } from "@/modules/content/policies";

describe("policy highlights", () => {
  it("every policy has two to four highlights", () => {
    for (const slug of policySlugs) {
      const count = findPolicy(slug)!.highlights.length;
      expect(count).toBeGreaterThanOrEqual(2);
      expect(count).toBeLessThanOrEqual(4);
    }
  });

  it("only repeat figures that the policy text itself states", () => {
    for (const slug of policySlugs) {
      const policy = findPolicy(slug)!;
      const text = policy.sections
        .flatMap((s) => s.body)
        .join(" ")
        .toLowerCase();
      for (const highlight of policy.highlights) expect(text).toContain(highlight.source.toLowerCase());
    }
  });
});
