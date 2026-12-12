import { pageProblems, redirectProblems, SMOKE_PATHS } from "@/modules/ops/smoke";

async function main() {
  const base = (process.argv[2] ?? process.env.SMOKE_URL ?? "").replace(/\/$/, "");
  if (!base.startsWith("https://"))
    throw new Error("Pass the live https address, for example pnpm smoke https://hadiarts-gallery.netlify.app");
  const problems: string[] = [];
  for (const path of SMOKE_PATHS) {
    const response = await fetch(`${base}${path}`, { redirect: "follow" });
    problems.push(...pageProblems(path, response));
    if (path === "/robots.txt" && !(await response.text()).includes(`${base}/sitemap.xml`))
      problems.push("/robots.txt does not point at this site's sitemap");
  }
  problems.push(...redirectProblems("/admin", await fetch(`${base}/admin`, { redirect: "manual" })));
  if (problems.length) {
    for (const problem of problems) console.error(`  ✗ ${problem}`);
    process.exit(1);
  }
  console.log(`  ✓ ${SMOKE_PATHS.length + 1} live checks passed on ${base}`);
}

void main();
