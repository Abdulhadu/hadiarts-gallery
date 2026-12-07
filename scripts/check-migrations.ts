import { existsSync, readFileSync } from "node:fs";
import { sql } from "drizzle-orm";
import { connectDatabase } from "@/db/connect";
import { pendingMigrations, type Journal } from "@/db/migration-status";

for (const file of [".env.local", ".env"]) if (existsSync(file)) process.loadEnvFile(file);

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) return;
  const journal = JSON.parse(readFileSync("drizzle/meta/_journal.json", "utf8")) as Journal;
  const { db, close } = connectDatabase(url);
  try {
    const result = await db.execute(sql`select count(*)::int as applied from drizzle.__drizzle_migrations`);
    const applied = (result as unknown as { rows: { applied: number }[] }).rows[0]?.applied ?? 0;
    const pending = pendingMigrations(journal, applied);
    if (pending.length) {
      console.warn(`\n  Database is missing ${pending.length} migration(s): ${pending.join(", ")}`);
      console.warn("  Run: pnpm db:migrate   (pages that need them will show empty until then)\n");
    }
  } catch {
    console.warn("\n  Could not check database migrations. If pages look empty, run: pnpm db:migrate\n");
  } finally {
    await close();
  }
}

void main();
