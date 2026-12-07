export type PriceOption = {
  sizeKey: string;
  label: string;
  basePriceCents: number | null;
  extraFigureCents: number;
  backgroundChangeCents: number;
  rushCents: number;
};

export type Extras = { figures: number; background: boolean; rush: boolean };

export type QuoteLine = { label: string; cents: number | null };

export type Quote = { totalCents: number | null; lines: QuoteLine[] };

export function quoteCommission(option: PriceOption, extras: Extras): Quote {
  const priced = option.basePriceCents !== null;
  const cents = (value: number) => (priced ? value : null);
  const extraFigures = Math.max(0, extras.figures - 1);
  const lines: QuoteLine[] = [{ label: `${option.label} painting`, cents: option.basePriceCents }];
  if (extraFigures > 0) {
    lines.push({
      label: `${extraFigures} extra figure${extraFigures === 1 ? "" : "s"}`,
      cents: cents(extraFigures * option.extraFigureCents),
    });
  }
  if (extras.background) lines.push({ label: "Background change", cents: cents(option.backgroundChangeCents) });
  if (extras.rush) lines.push({ label: "Rush (faster delivery)", cents: cents(option.rushCents) });
  const totalCents = priced ? lines.reduce((sum, line) => sum + (line.cents ?? 0), 0) : null;
  return { totalCents, lines };
}
