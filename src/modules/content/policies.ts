export type PolicySection = { heading: string; body: readonly string[] };
export type PolicyHighlight = { value: string; label: string; source: string };
export type Policy = {
  title: string;
  intro: string;
  updated: string;
  highlights: readonly PolicyHighlight[];
  sections: readonly PolicySection[];
};

const UPDATED = "8 December 2026";

const policies = {
  shipping: {
    title: "Shipping",
    intro: "Every painting is made to order in oil, so it needs time to dry before it can be packed and sent.",
    updated: UPDATED,
    highlights: [
      { value: "7 to 10 days", label: "minimum drying time", source: "at least 7 to 10 days to dry" },
      { value: "1 to 3 weeks", label: "drying for large or textured pieces", source: "drying takes 1 to 3 weeks" },
      { value: "Video", label: "of your painting being packed", source: "a video of it being packed" },
    ],
    sections: [
      {
        heading: "Drying time",
        body: [
          "Each painting needs at least 7 to 10 days to dry before it can be shipped.",
          "Larger paintings and thickly textured pieces can take about 15 days. In total, drying takes 1 to 3 weeks depending on the size and texture of your painting.",
        ],
      },
      {
        heading: "Shipping cost",
        body: [
          "Shipping depends on your country and the size of the painting. You can see an estimate on the pricing page, and the final figure is on your invoice.",
        ],
      },
      {
        heading: "Packing video",
        body: [
          "When your painting is dispatched, Hadi emails you a video of it being packed, so you can see the condition it left in.",
        ],
      },
      {
        heading: "Damage in transit",
        body: [
          "Damage caused by the shipping company is outside Hadi's control. There is no guarantee or refund for damage that happens in transit.",
        ],
      },
    ],
  },
  refunds: {
    title: "Refunds and revisions",
    intro: "How revisions work, and when a refund is and is not possible.",
    updated: UPDATED,
    highlights: [
      { value: "5", label: "revisions with every custom painting", source: "includes 5 revisions" },
      { value: "No refund", label: "on customised paintings", source: "no refund for customised paintings" },
    ],
    sections: [
      {
        heading: "Revisions",
        body: [
          "Each custom painting includes 5 revisions.",
          "A revision covers anything Hadi missed, or anything that does not match your reference photo.",
          "New requests that were not part of the order when it was finalised are not covered by revisions.",
        ],
      },
      {
        heading: "Abstract and textured paintings",
        body: [
          "Abstract and texture work is done freehand, so a 100% identical copy of an existing abstract painting is not possible.",
        ],
      },
      {
        heading: "Refunds",
        body: [
          "There is no refund for customised paintings.",
          "If you ordered a painting similar to one Hadi has already made and the result does not match the reference, a refund may be possible after the conditions of the order are checked.",
          "There is no refund for damage caused by the shipping company.",
        ],
      },
    ],
  },
  privacy: {
    title: "Privacy",
    intro: "What this site collects when you use it, and why.",
    updated: UPDATED,
    highlights: [
      { value: "Private", label: "commission photos, never shown on the site", source: "stored privately" },
      { value: "No cookies", label: "for visit statistics", source: "uses no cookies" },
      { value: "No card details", label: "taken on this site", source: "does not take card details" },
    ],
    sections: [
      {
        heading: "What you send",
        body: [
          "When you request a painting, you give your name, email, country, the details of the painting and the photos you upload. When you use the contact form, you give your name, email and message.",
          "This is used to quote, paint and ship your order, and to reply to you.",
        ],
      },
      {
        heading: "Your photos",
        body: ["Photos you upload for a commission are stored privately. They are not shown on the site."],
      },
      {
        heading: "Payment",
        body: [
          "This site does not take card details. Payment is made by Payoneer or bank transfer, as shown on your invoice.",
        ],
      },
      {
        heading: "Visit statistics",
        body: [
          "This site counts page visits and a few actions, such as sending the order form or opening the 3D gallery, using Umami, a privacy-friendly statistics service. It uses no cookies for this, and it records which action happened, not what you type.",
        ],
      },
      {
        heading: "Spam protection",
        body: ["Forms on this site use Cloudflare Turnstile to block automated spam."],
      },
      {
        heading: "Questions",
        body: ["To ask about the information held about you, email hadi27767@gmail.com."],
      },
    ],
  },
  terms: {
    title: "Terms",
    intro: "The basics of ordering a painting from HadiArts Gallery.",
    updated: UPDATED,
    highlights: [
      { value: "Pay after", label: "you agree the final price", source: "pay only after you agree the final price" },
      { value: "5", label: "revisions with every custom painting", source: "includes 5 revisions" },
      { value: "1 to 3 weeks", label: "drying before shipping", source: "1 to 3 weeks to dry" },
    ],
    sections: [
      {
        heading: "Made to order",
        body: [
          "Each painting is hand-painted by Hadi after your order is agreed. You pay only after you agree the final price.",
        ],
      },
      {
        heading: "Payment",
        body: ["Payment is made by Payoneer or bank transfer, using the details on your invoice."],
      },
      {
        heading: "Timing",
        body: [
          "Oil paintings need 1 to 3 weeks to dry before shipping, depending on size and texture. See the shipping policy for details.",
        ],
      },
      {
        heading: "Revisions and refunds",
        body: ["Each custom painting includes 5 revisions. Refunds are limited; see the refunds and revisions policy."],
      },
    ],
  },
} as const satisfies Record<string, Policy>;

export type PolicySlug = keyof typeof policies;

export const policySlugs = Object.keys(policies) as PolicySlug[];

export function findPolicy(slug: string): Policy | undefined {
  return Object.hasOwn(policies, slug) ? policies[slug as PolicySlug] : undefined;
}
