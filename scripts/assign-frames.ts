import { existsSync } from "node:fs";
import { connectDatabase } from "@/db/connect";
import { assignFrames } from "@/modules/catalog/assign-frames";

for (const file of [".env.local", ".env"]) if (existsSync(file)) process.loadEnvFile(file);

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is missing from .env.local");
  const apply = !process.argv.includes("--dry-run");
  const { db, close } = connectDatabase(url);
  try {
    const changes = await assignFrames(db, { apply });
    for (const c of changes) console.log(`${c.frame.padEnd(7)} ${c.slug}`);
    console.log(`${changes.length} painting(s) ${apply ? "updated" : "would be updated"}`);
  } finally {
    await close();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
