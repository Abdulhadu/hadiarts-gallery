import { describe, expect, it } from "vitest";
import { edgeShortcut } from "@/modules/ops/edge-shortcuts";

describe("edgeShortcut", () => {
  it.each(["/.env", "/.env.production", "/.git/config", "/xmlrpc.php", "/wp-login.php", "/wp-admin/setup.php"])(
    "answers the scanner path %s as gone without rendering a page",
    (path) => {
      expect(edgeShortcut(path)).toEqual({ kind: "gone" });
    },
  );

  it.each(["/blog/wp-includes/wlwmanifest.xml", "/wp-content/plugins/x.js", "/api/config.json", "/appsettings.json"])(
    "answers %s as gone",
    (path) => {
      expect(edgeShortcut(path)).toEqual({ kind: "gone" });
    },
  );

  it.each(["/product/wood-print-wall-art", "/tag/painting-online", "/shop", "/shop/old-item"])(
    "sends the old shop address %s to the gallery",
    (path) => {
      expect(edgeShortcut(path)).toEqual({ kind: "redirect", to: "/gallery" });
    },
  );

  it.each(["/", "/gallery", "/portraits", "/art/night-prism", "/admin/sign-in", "/api/auth/session", "/environment"])(
    "leaves the real page %s alone",
    (path) => {
      expect(edgeShortcut(path)).toBeNull();
    },
  );
});
