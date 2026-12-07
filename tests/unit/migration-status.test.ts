import { describe, expect, it } from "vitest";
import { pendingMigrations } from "@/db/migration-status";

const journal = { entries: [{ tag: "0000_init" }, { tag: "0001_seed_catalog" }, { tag: "0002_media_reference" }] };

describe("pendingMigrations", () => {
  it("lists the migrations the database has not applied yet", () => {
    expect(pendingMigrations(journal, 2)).toEqual(["0002_media_reference"]);
  });

  it("is empty when the database is up to date or ahead", () => {
    expect(pendingMigrations(journal, 3)).toEqual([]);
    expect(pendingMigrations(journal, 5)).toEqual([]);
  });

  it("lists everything for a new database", () => {
    expect(pendingMigrations(journal, 0)).toHaveLength(3);
  });
});
