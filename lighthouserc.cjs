const base = process.env.LHCI_BASE_URL ?? "http://localhost:3100";
const paths = [
  "/",
  "/gallery",
  "/portraits",
  "/virtual-gallery",
  "/commission",
  "/pricing",
  "/about",
  "/faq",
  "/contact",
  "/policies/shipping",
];

module.exports = {
  ci: {
    collect: {
      url: paths.map((p) => `${base}${p}`),
      startServerCommand: process.env.LHCI_BASE_URL ? undefined : "pnpm start -p 3100",
      startServerReadyPattern: "Ready",
      numberOfRuns: 3,
      settings: { chromeFlags: "--no-sandbox --headless=new" },
    },
    assert: {
      assertions: {
        "categories:performance": ["error", { minScore: 0.9, aggregationMethod: "median-run" }],
        "categories:accessibility": ["error", { minScore: 0.9 }],
        "categories:best-practices": ["error", { minScore: 0.9 }],
        "categories:seo": ["error", { minScore: 0.9 }],
      },
    },
    upload: { target: "filesystem", outputDir: ".lighthouseci/reports" },
  },
};
