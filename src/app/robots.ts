import type { MetadataRoute } from "next";
import { site } from "@/lib/site";
import { absolute } from "@/modules/seo/structured-data";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api"] }],
    sitemap: absolute(site.url, "/sitemap.xml"),
  };
}
