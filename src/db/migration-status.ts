export type Journal = { entries: { tag: string }[] };

export function pendingMigrations(journal: Journal, appliedCount: number): string[] {
  return journal.entries.slice(Math.max(0, appliedCount)).map((entry) => entry.tag);
}
