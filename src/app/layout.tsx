import type { Metadata, Viewport } from "next";
import { site } from "@/lib/site";
import { cormorant, inter } from "./fonts";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name}: hand-painted oil portraits and canvases`, template: `%s | ${site.name}` },
  description:
    "Original oil paintings and commissioned portraits painted by hand from your photos. Memorial, pet and family portraits, abstract and landscape canvases, shipped worldwide.",
  openGraph: {
    siteName: site.name,
    type: "website",
    locale: "en_US",
    images: [{ url: "/og/default.jpg", width: 1200, height: 630, alt: `${site.name}: hand-painted oil paintings` }],
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#F7F3EC",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${inter.variable} ${cormorant.variable}`}>
      <body>{children}</body>
    </html>
  );
}
