import type { NextConfig } from "next";
import { securityHeaders, type Mode } from "./src/lib/security-headers";

const mode = (process.env.NODE_ENV ?? "production") as Mode;

const nextConfig: NextConfig = {
  poweredByHeader: false,
  reactStrictMode: true,
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders(mode) }];
  },
};

export default nextConfig;
