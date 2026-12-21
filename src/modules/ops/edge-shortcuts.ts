export type EdgeShortcut = { kind: "gone" } | { kind: "redirect"; to: string };

const SCANNER_FILES = new Set([
  "/api/.env",
  "/api/env",
  "/api/env.js",
  "/api/config",
  "/api/config.js",
  "/api/config.json",
  "/config.json",
  "/appsettings.json",
  "/env.js",
  "/runtime-config.js",
  "/openapi.json",
]);

const WORDPRESS_SEGMENTS = new Set(["wp-admin", "wp-includes", "wp-content"]);

function isScannerProbe(path: string): boolean {
  if (path.startsWith("/.env") || path.startsWith("/.git/") || path.endsWith(".php")) return true;
  if (SCANNER_FILES.has(path)) return true;
  return path.split("/").some((segment) => WORDPRESS_SEGMENTS.has(segment));
}

function isOldShopPath(path: string): boolean {
  return path.startsWith("/product/") || path.startsWith("/tag/") || path === "/shop" || path.startsWith("/shop/");
}

export function edgeShortcut(path: string): EdgeShortcut | null {
  if (isScannerProbe(path)) return { kind: "gone" };
  if (isOldShopPath(path)) return { kind: "redirect", to: "/gallery" };
  return null;
}
