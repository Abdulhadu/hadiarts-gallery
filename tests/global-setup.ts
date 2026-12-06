import { loadEnv } from "vite";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { connectDatabase } from "../src/db/connect";

export default async function setup(): Promise<void> {
  const env = { ...loadEnv("test", process.cwd(), ""), ...process.env };
  const url = env.TEST_DATABASE_URL ?? env.DATABASE_URL;
  if (!url || new URL(url).hostname.endsWith(".neon.tech")) return;
  const { db, close } = connectDatabase(url);
  try {
    await migrate(db as never, { migrationsFolder: "./drizzle" });
  } finally {
    await close();
  }
}
