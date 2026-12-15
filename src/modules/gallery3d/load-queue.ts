type Job = { priority: number; run: () => Promise<void>; cancelled: boolean };

export function createLoadQueue(concurrency: number) {
  const waiting: Job[] = [];
  let running = 0;

  const pump = () => {
    while (running < concurrency && waiting.length > 0) {
      waiting.sort((a, b) => a.priority - b.priority);
      const job = waiting.shift()!;
      if (job.cancelled) continue;
      running++;
      void job
        .run()
        .catch(() => undefined)
        .finally(() => {
          running--;
          pump();
        });
    }
  };

  return {
    add(priority: number, run: () => Promise<void>): () => void {
      const job: Job = { priority, run, cancelled: false };
      waiting.push(job);
      queueMicrotask(pump);
      return () => {
        job.cancelled = true;
      };
    },
  };
}
