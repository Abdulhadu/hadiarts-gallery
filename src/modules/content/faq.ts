export type FaqItem = { question: string; answer: string; link?: { href: string; label: string } };

export const faqItems: readonly FaqItem[] = [
  {
    question: "How many revisions do I get?",
    answer:
      "Each custom painting includes 5 revisions. A revision covers anything Hadi missed or anything that does not match your reference photo. New requests that were not part of the order when it was finalised are not covered.",
    link: { href: "/policies/refunds", label: "Refunds and revisions policy" },
  },
  {
    question: "Can you paint an identical copy of an abstract painting?",
    answer:
      "Not exactly. Abstract and texture work is done freehand, so a 100% identical copy is not possible. Hadi can paint one in the same spirit, colours and texture.",
  },
  {
    question: "How long until my painting ships?",
    answer:
      "Oil paint needs time to dry before a painting can be packed. Drying takes at least 7 to 10 days, and about 15 days for larger or thickly textured paintings, so 1 to 3 weeks depending on size and texture. Ask Hadi for the full timeline for your painting.",
    link: { href: "/policies/shipping", label: "Shipping policy" },
  },
  {
    question: "Can I get a refund?",
    answer:
      "There is no refund for customised paintings. If you ordered a painting similar to one Hadi has already made and the result does not match the reference, a refund may be possible after the conditions of the order are checked.",
    link: { href: "/policies/refunds", label: "Refunds and revisions policy" },
  },
  {
    question: "What if my painting is damaged in shipping?",
    answer:
      "Damage caused by the shipping company is outside Hadi's control, so there is no guarantee or refund for it. To keep things transparent, Hadi emails you a video of your painting being packed when it is dispatched.",
  },
  {
    question: "How do I pay?",
    answer:
      "Once you agree the final price, Hadi sends an invoice. You pay by Payoneer or bank transfer using the details on it.",
  },
  {
    question: "How much does shipping cost?",
    answer: "It depends on your country and the size of the painting. The pricing page has a shipping estimate.",
    link: { href: "/pricing", label: "Pricing and shipping" },
  },
  {
    question: "How do I reach Hadi?",
    answer: "Email hadi27767@gmail.com, use the contact form, or message on WhatsApp.",
    link: { href: "/contact", label: "Contact" },
  },
];
