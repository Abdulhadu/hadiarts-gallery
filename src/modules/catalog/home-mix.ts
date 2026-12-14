import type { ProductCard } from "./catalog-types";

export function interleaveByCategory(cards: readonly ProductCard[]): ProductCard[] {
  const groups = new Map<string, ProductCard[]>();
  for (const card of cards) {
    const group = groups.get(card.categorySlug);
    if (group) group.push(card);
    else groups.set(card.categorySlug, [card]);
  }
  const queues = [...groups.values()];
  const mixed: ProductCard[] = [];
  for (let round = 0; mixed.length < cards.length; round++) {
    for (const queue of queues) {
      const card = queue[round];
      if (card) mixed.push(card);
    }
  }
  return mixed;
}
