import { Analytics } from "@vercel/analytics/next";
import { AnalyticsClicks } from "@/components/site/analytics-clicks";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { WhatsAppButton } from "@/components/site/whatsapp-button";

export default function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <WhatsAppButton />
      <AnalyticsClicks />
      {process.env.VERCEL === "1" ? <Analytics /> : null}
    </>
  );
}
