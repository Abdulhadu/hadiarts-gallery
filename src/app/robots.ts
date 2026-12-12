import type { MetadataRoute } from "next";
import { isPublicDeploy } from "@/lib/deploy-context";
import { site } from "@/lib/site";
import { absolute } from "@/modules/seo/structured-data";

export default function robots(): MetadataRoute.Robots {
  if (!isPublicDeploy()) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api"] }],
    sitemap: absolute(site.url, "/sitemap.xml"),
  };
}
