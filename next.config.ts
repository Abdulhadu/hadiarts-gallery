import type { NextConfig } from "next";
import { analyticsSiteId, isPublicDeploy } from "./src/lib/deploy-context";
import { securityHeaders, type Mode } from "./src/lib/security-headers";

const mode = (process.env.NODE_ENV ?? "production") as Mode;
const headerOptions = { analytics: Boolean(analyticsSiteId()), noindex: !isPublicDeploy() };

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  serverExternalPackages: ["@react-pdf/renderer", "pdfkit"],
  outputFileTracingIncludes: {
    "/**": ["./node_modules/.pnpm/pdfkit@*/node_modules/pdfkit/js/standard-fonts/**/*.cjs"],
  },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders(mode, headerOptions) }];
  },
};

export default nextConfig;
