import { afterEach, describe, expect, it, vi } from "vitest";
import { connectDatabase } from "@/db/connect";

const logged = vi.hoisted(() => ({ error: vi.fn() }));
vi.mock("@/lib/logger", () => ({ logger: logged }));

const opened: { close: () => Promise<void> }[] = [];
afterEach(async () => {
  await Promise.all(opened.splice(0).map((c) => c.close()));
});

describe.each([
  ["node-postgres", "postgres://user@localhost:1/db"],
  ["neon", "postgres://user:pw@ep-test-123.eu-central-1.aws.neon.tech/db?sslmode=require"],
])("connectDatabase (%s)", (_name, url) => {
  it("survives an idle-client error on the pool and logs it", () => {
    const connection = connectDatabase(url);
    opened.push(connection);
    expect(() => connection.pool.emit("error", new Error("terminating connection"))).not.toThrow();
    expect(logged.error).toHaveBeenCalled();
  });
});
