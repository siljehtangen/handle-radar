import { compareOffers } from "./compare";
import type { BaseUnit, ProductWithOffers } from "./types";
import { unitPrice } from "./unitPrice";

export const SORT_OPTIONS = [
  { value: "relevans", label: "Mest relevant" },
  { value: "pris", label: "Lavest pris" },
  { value: "enhetspris", label: "Pris per kg/l" },
] as const;

export type SortOrder = (typeof SORT_OPTIONS)[number]["value"];

export const DEFAULT_SORT: SortOrder = "relevans";

/** Turns a raw `?sort=` value into a known sort order. */
export function parseSort(raw: string | string[] | undefined): SortOrder {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return SORT_OPTIONS.find((option) => option.value === value)?.value ?? DEFAULT_SORT;
}

/** The price a result card shows, or null when it shows none. */
function shownPrice(item: ProductWithOffers, now: Date, showOutdated: boolean): number | null {
  const comparison = compareOffers(item.offers, now);
  if (comparison.basis === "outdated" && !showOutdated) return null;
  return comparison.cheapest[0]?.price ?? null;
}

interface SortKey {
  item: ProductWithOffers;
  price: number | null;
  unit: BaseUnit | null;
  perUnit: number | null;
}

const UNIT_ORDER: Array<BaseUnit | null> = ["kg", "l", "stk", null];

/** Sorts nulls last, keeping the existing order for ties. */
function byNullableNumber(a: number | null, b: number | null): number {
  if (a === null || b === null) return Number(a === null) - Number(b === null);
  return a - b;
}

/**
 * Orders search results. Relevance keeps the API's order. Price per kg/l only
 * compares like with like: products are grouped by unit, the unit most results
 * use first, and products without a known size go last.
 */
export function sortResults(
  items: ProductWithOffers[],
  order: SortOrder,
  now: Date,
  showOutdated: boolean,
): ProductWithOffers[] {
  if (order === "relevans") return items;

  const keys: SortKey[] = items.map((item) => {
    const price = shownPrice(item, now, showOutdated);
    const quantity = item.product.quantity;
    const hasUnitPrice = price !== null && quantity !== null;
    return {
      item,
      price,
      unit: hasUnitPrice ? quantity.unit : null,
      perUnit: hasUnitPrice ? unitPrice(price, quantity) : null,
    };
  });

  if (order === "pris") {
    return keys.sort((a, b) => byNullableNumber(a.price, b.price)).map((key) => key.item);
  }

  const unitCounts = new Map<BaseUnit, number>();
  for (const key of keys) if (key.unit) unitCounts.set(key.unit, (unitCounts.get(key.unit) ?? 0) + 1);
  const unitRank = (unit: BaseUnit | null) => (unit === null ? -1 : (unitCounts.get(unit) ?? 0));
  // Breaks ties between equally common units, so groups never interleave.
  const unitOrder = (unit: BaseUnit | null) => UNIT_ORDER.indexOf(unit);

  return keys
    .sort(
      (a, b) =>
        unitRank(b.unit) - unitRank(a.unit) ||
        unitOrder(a.unit) - unitOrder(b.unit) ||
        byNullableNumber(a.perUnit, b.perUnit) ||
        byNullableNumber(a.price, b.price),
    )
    .map((key) => key.item);
}
