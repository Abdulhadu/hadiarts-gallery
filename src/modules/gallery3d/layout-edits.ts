export function move<T>(items: readonly T[], index: number, delta: -1 | 1): T[] {
  const target = index + delta;
  if (index < 0 || index >= items.length || target < 0 || target >= items.length) return [...items];
  const next = [...items];
  [next[index], next[target]] = [next[target]!, next[index]!];
  return next;
}

export function toggleFeatured(featured: readonly string[], id: string, max: number): string[] {
  if (featured.includes(id)) return featured.filter((x) => x !== id);
  return featured.length >= max ? [...featured] : [...featured, id];
}
