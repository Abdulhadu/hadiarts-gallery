import { describe, expect, it } from "vitest";
import { createLoadQueue } from "@/modules/gallery3d/load-queue";

function deferred() {
  let resolve!: () => void;
  const promise = new Promise<void>((r) => (resolve = r));
  return { promise, resolve };
}

describe("load queue", () => {
  it("runs at most the given number of jobs at once, most urgent first", async () => {
    const queue = createLoadQueue(2);
    const started: string[] = [];
    const gates = new Map<string, ReturnType<typeof deferred>>();
    const job = (name: string) => () => {
      started.push(name);
      const gate = deferred();
      gates.set(name, gate);
      return gate.promise;
    };
    queue.add(5, job("far"));
    queue.add(1, job("near"));
    queue.add(3, job("middle"));
    queue.add(9, job("farthest"));
    await Promise.resolve();
    expect(started).toEqual(["near", "middle"]);
    gates.get("near")!.resolve();
    await new Promise((r) => setTimeout(r, 0));
    expect(started).toEqual(["near", "middle", "far"]);
  });

  it("skips a job cancelled before it starts", async () => {
    const queue = createLoadQueue(1);
    const started: string[] = [];
    const gate = deferred();
    queue.add(1, () => {
      started.push("a");
      return gate.promise;
    });
    const cancel = queue.add(2, async () => {
      started.push("b");
    });
    cancel();
    gate.resolve();
    await new Promise((r) => setTimeout(r, 0));
    expect(started).toEqual(["a"]);
  });
});
