import Script from "next/script";
import { AnalyticsClicks } from "@/components/site/analytics-clicks";
import { Footer } from "@/components/site/footer";
import { Header } from "@/components/site/header";
import { WhatsAppButton } from "@/components/site/whatsapp-button";
import { analyticsSiteId, isPublicDeploy } from "@/lib/deploy-context";

export default function SiteLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const statsId = isPublicDeploy() ? analyticsSiteId() : undefined;
  return (
    <>
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <WhatsAppButton />
      <AnalyticsClicks />
      {statsId ? (
        <Script
          src="https://cloud.umami.is/script.js"
          data-website-id={statsId}
          data-do-not-track="true"
          strategy="afterInteractive"
        />
      ) : null}
    </>
  );
}
