import type { NewProductRow, ProductWriter } from "@/modules/catalog/product-admin-types";

export class FakeProductWriter implements ProductWriter {
  readonly rows = new Map<string, NewProductRow>();
  failNextWith?: unknown;
  private seq = 0;

  async slugExists(slug: string, exceptId?: string): Promise<boolean> {
    return [...this.rows.entries()].some(([id, row]) => row.slug === slug && id !== exceptId);
  }

  async insert(row: NewProductRow): Promise<{ id: string }> {
    this.throwIfArmed();
    const id = `00000000-0000-4000-8000-${String(++this.seq).padStart(12, "0")}`;
    this.rows.set(id, row);
    return { id };
  }

  async update(id: string, row: NewProductRow): Promise<boolean> {
    this.throwIfArmed();
    if (!this.rows.has(id)) return false;
    this.rows.set(id, row);
    return true;
  }

  private throwIfArmed() {
    if (this.failNextWith === undefined) return;
    const error = this.failNextWith;
    this.failNextWith = undefined;
    throw error;
  }
}
