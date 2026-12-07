const PRICE = /^(\d{1,3}(,\d{3})+|\d+)(\.\d{1,2})?$/;

export function parsePrice(raw: string): number | undefined {
  const trimmed = raw.trim();
  if (trimmed === "") return undefined;
  if (!PRICE.test(trimmed)) return Number.NaN;
  return Math.round(Number(trimmed.replaceAll(",", "")) * 100);
}

export function formatMoney(cents: number, currency: string): string {
  const whole = cents % 100 === 0;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: whole ? 0 : 2,
  }).format(cents / 100);
}
