import { existsSync, readdirSync, readFileSync } from "node:fs";

const dir = ".lighthouseci";
if (!existsSync(dir)) process.exit(0);
const keys = [
  "first-contentful-paint",
  "largest-contentful-paint",
  "total-blocking-time",
  "cumulative-layout-shift",
  "speed-index",
];
for (const file of readdirSync(dir).filter((f) => f.startsWith("lhr-") && f.endsWith(".json"))) {
  const report = JSON.parse(readFileSync(`${dir}/${file}`, "utf8"));
  const metrics = keys.map((k) => `${k.replace(/-/g, " ")}: ${report.audits[k]?.displayValue ?? "-"}`).join(", ");
  const heavy = (report.audits["bootup-time"]?.details?.items ?? [])
    .slice(0, 3)
    .map((i) => `${i.url.split("/").pop()} ${Math.round(i.total)}ms`)
    .join(", ");
  console.log(
    `${new URL(report.finalDisplayedUrl).pathname} perf ${Math.round(report.categories.performance.score * 100)} | ${metrics} | heaviest scripts: ${heavy}`,
  );
}
