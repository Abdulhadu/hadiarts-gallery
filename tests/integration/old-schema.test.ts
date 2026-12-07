import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Client } from "pg";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { connectDatabase, type Connection } from "@/db/connect";
import { createCatalogRepository } from "@/modules/catalog/catalog-repository";

const url = process.env.TEST_DATABASE_URL ?? process.env.DATABASE_URL;
const name = `t_old_schema_${process.pid}`;

async function admin(statement: string) {
  const client = new Client({ connectionString: url });
  await client.connect();
  try {
    await client.query(statement);
  } finally {
    await client.end();
  }
}

describe.skipIf(!url)("public pages on a database one migration behind (database)", () => {
  let connection: Connection;
  let folder: string;

  beforeAll(async () => {
    await admin(`drop database if exists ${name}`);
    await admin(`create database ${name}`);
    folder = mkdtempSync(path.join(tmpdir(), "old-schema-"));
    cpSync("drizzle", folder, { recursive: true });
    const journalPath = path.join(folder, "meta", "_journal.json");
    const journal = JSON.parse(readFileSync(journalPath, "utf8")) as { entries: { tag: string }[] };
    journal.entries = journal.entries.filter((e) => e.tag < "0002");
    writeFileSync(journalPath, JSON.stringify(journal));
    const target = new URL(url!);
    target.pathname = `/${name}`;
    connection = connectDatabase(target.toString());
    await migrate(connection.db as never, { migrationsFolder: folder });
  });

  afterAll(async () => {
    await connection?.close();
    rmSync(folder, { recursive: true, force: true });
    await admin(`drop database if exists ${name}`);
  });

  it("still serves the gallery, featured, related and before-and-after without the client-photo value", async () => {
    const repo = createCatalogRepository(connection.db);
    await expect(repo.listPublished({ typeKey: "painting", limit: 5 })).resolves.toEqual([]);
    await expect(repo.listFeatured(6)).resolves.toEqual([]);
    await expect(repo.listRelated("00000000-0000-4000-8000-000000000001", "nature", 4)).resolves.toEqual([]);
    await expect(repo.listBeforeAfter("portraits", 3)).resolves.toEqual([]);
  });
});
