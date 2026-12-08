export const site = {
  name: "HadiArts Gallery",
  tagline: "Hand-painted oil portraits and canvases, from your photo to your wall",
  email: "hadi27767@gmail.com",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  whatsappNumber: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER ?? "923137707410",
  whatsappGreeting: "Hello HadiArts Gallery, I'd like to ask about a painting.",
  nav: [
    { href: "/gallery", label: "Gallery" },
    { href: "/portraits", label: "Portraits" },
    { href: "/abstract", label: "Abstract" },
    { href: "/nature", label: "Nature" },
    { href: "/pricing", label: "Pricing" },
    { href: "/about", label: "About" },
  ],
  footer: [
    { href: "/faq", label: "FAQ" },
    { href: "/contact", label: "Contact" },
    { href: "/policies/shipping", label: "Shipping" },
    { href: "/policies/refunds", label: "Refunds and revisions" },
    { href: "/policies/privacy", label: "Privacy" },
    { href: "/policies/terms", label: "Terms" },
  ],
} as const;
