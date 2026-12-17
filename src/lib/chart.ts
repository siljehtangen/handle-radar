/** Rounds a raw step up to 1, 2, 2.5 or 5 times a power of ten. */
function niceStep(rough: number): number {
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const fraction = rough / magnitude;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return nice * magnitude;
}

export interface PriceScale {
  min: number;
  max: number;
  /** Evenly spaced, round tick values from min to max. */
  ticks: number[];
}

/**
 * A price axis with some air around the data and about four round ticks.
 * Prices don't start at zero: a line chart is about change, and from zero a
 * few kroner of movement would be a flat line.
 */
export function priceScale(lowest: number, highest: number, targetTicks = 4): PriceScale {
  const spread = highest - lowest;
  const padding = spread === 0 ? Math.max(1, highest * 0.05) : spread * 0.25;
  const step = niceStep((spread + 2 * padding) / (targetTicks - 1));

  const min = Math.max(0, Math.floor((lowest - padding) / step) * step);
  const max = Math.ceil((highest + padding) / step) * step;

  const ticks: number[] = [];
  // Work in whole steps and round, so 0.1 + 0.2 style errors don't leak into labels.
  const count = Math.round((max - min) / step);
  for (let i = 0; i <= count; i++) ticks.push(Math.round((min + i * step) * 100) / 100);

  return { min, max, ticks };
}
