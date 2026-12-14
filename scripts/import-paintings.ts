import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { connectDatabase } from "@/db/connect";
import { createImportDeps } from "@/modules/catalog/import-deps";
import {
  publishListings,
  retireListings,
  runImport,
  type ImportEntry,
  type ImportRow,
} from "@/modules/catalog/import-paintings";
import { parsePaintingFilename } from "@/modules/catalog/painting-filename";

const batchIndex = process.argv.indexOf("--batch");
const batch = batchIndex > -1 ? process.argv[batchIndex + 1] : undefined;
if (batch !== undefined && !/^[a-z0-9-]+$/.test(batch)) throw new Error("--batch takes a folder name like abstract");
const ROOT = batch ? path.join("content/paintings", batch) : "content/paintings";
const IMAGES = path.join(ROOT, "images");
const REPORT = path.join(ROOT, "import-report.md");

for (const file of [".env.local", ".env"]) if (existsSync(file)) process.loadEnvFile(file);

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is missing from .env.local`);
  return value;
}

function table(rows: ImportRow[]): string {
  const head =
    "| Painting | File | Category | Size | Listing | Photo | Status |\n| --- | --- | --- | --- | --- | --- | --- |";
  const body = rows.map(
    (r) => `| ${r.title} | ${r.file} | ${r.category} | ${r.size} | ${r.outcome} | ${r.photo} | ${r.status} |`,
  );
  const notes = rows.filter((r) => r.note).map((r) => `- ${r.title}: ${r.note}`);
  return [head, ...body, notes.length ? `\n${notes.join("\n")}` : ""].join("\n");
}

async function main() {
  const entries = JSON.parse(await readFile(path.join(ROOT, "manifest.json"), "utf8")) as ImportEntry[];
  const files = entries.flatMap((e) => [e.file, ...(e.extraPhotos ?? []).map((x) => x.file)]);
  const missing = files.filter((file) => !existsSync(path.join(IMAGES, file)));
  if (missing.length) throw new Error(`Put these files in ${IMAGES}: ${missing.join(", ")}`);
  const retireFile = path.join(ROOT, "retire.json");
  const retire = existsSync(retireFile) ? (JSON.parse(await readFile(retireFile, "utf8")) as string[]) : [];
  const publishFile = path.join(ROOT, "publish.json");
  const publish = existsSync(publishFile) ? (JSON.parse(await readFile(publishFile, "utf8")) as string[]) : [];

  if (process.argv.includes("--dry-run")) {
    for (const slug of retire) console.log(`Will archive ${slug}`);
    for (const slug of publish) console.log(`Will publish ${slug}`);
    for (const e of entries) {
      const p = parsePaintingFilename(e.file);
      const size = (e.widthCm ?? p.widthCm) ? `${e.widthCm ?? p.widthCm} × ${e.heightCm ?? p.heightCm} cm` : "unknown";
      console.log(`${e.title.padEnd(28)} ${(e.category ?? p.category ?? "unknown").padEnd(10)} ${size}`);
    }
    return;
  }

  const { db, close } = connectDatabase(required("DATABASE_URL"));
  try {
    const deps = createImportDeps(db, {
      cloudinary: {
        cloudName: required("CLOUDINARY_CLOUD_NAME"),
        apiKey: required("CLOUDINARY_API_KEY"),
        apiSecret: required("CLOUDINARY_API_SECRET"),
      },
      imagesDir: IMAGES,
    });
    for (const r of await retireListings(retire, deps)) console.log(`Archive ${r.slug}: ${r.outcome}`);
    const rows = await runImport(entries, deps);
    for (const r of await publishListings(publish, deps)) console.log(`Publish ${r.slug}: ${r.outcome}`);
    const report = `# Painting import\n\nRun on ${new Date().toISOString()}\n\n${table(rows)}\n`;
    await writeFile(REPORT, report);
    console.log(table(rows));
    console.log(`\nReport saved to ${REPORT}. Running it again is safe: finished paintings are left as they are.`);
    if (rows.some((r) => r.outcome.startsWith("failed") || r.photo.startsWith("failed"))) process.exitCode = 1;
  } finally {
    await close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
