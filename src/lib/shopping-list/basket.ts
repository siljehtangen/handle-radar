import type { Offer, Store } from "@/lib/products/types";

export interface BasketLine {
  ean: string;
  quantity: number;
}

export interface StoreTotal {
  store: Store;
  /** Sum of price × quantity for the items this store has, in NOK. */
  total: number;
  /** EANs on the list (that have a price somewhere) this store doesn't sell. */
  missing: string[];
  isComplete: boolean;
}

export interface SplitPick {
  ean: string;
  quantity: number;
  offer: Offer;
}

export interface BasketComparison {
  /** Every store, best first: stores with everything by total, then by how much they have. */
  stores: StoreTotal[];
  /** The cheapest store that has every priced item, if any store has them all. */
  cheapestStore: StoreTotal | null;
  /** How much the cheapest complete store saves over the priciest complete one. */
  maxSaving: number;
  /** Buying every item where it is cheapest, possibly across several stores. */
  split: {
    total: number;
    picks: SplitPick[];
    storeCount: number;
    /** How much cheaper than the cheapest single store (0 when there is none). */
    saving: number;
  };
  /** Items on the list that no store has a current price for. */
  unpriced: string[];
  /** Cheapest offer per EAN, for showing next to each item. */
  cheapestByEan: Record<string, Offer | null>;
}

/** Money is added up in øre to avoid floating point drift. */
const toOre = (nok: number) => Math.round(nok * 100);
const toNok = (ore: number) => ore / 100;

function cheapestOffer(offers: Offer[]): Offer | null {
  return offers.reduce<Offer | null>(
    (best, offer) => (best === null || toOre(offer.price) < toOre(best.price) ? offer : best),
    null,
  );
}

/**
 * Compares the whole shopping list across stores. `pricesByEan` should hold
 * only current prices: an outdated price must not make a store look cheapest.
 */
export function compareBasket(lines: BasketLine[], pricesByEan: Record<string, Offer[]>): BasketComparison {
  const priced = lines.filter((line) => (pricesByEan[line.ean] ?? []).length > 0);
  const unpriced = lines.filter((line) => !priced.includes(line)).map((line) => line.ean);

  // Per store: running total and which priced items it has.
  const byStore = new Map<string, { store: Store; ore: number; has: Set<string> }>();
  for (const line of priced) {
    for (const offer of pricesByEan[line.ean]) {
      const entry = byStore.get(offer.store.code) ?? { store: offer.store, ore: 0, has: new Set<string>() };
      entry.ore += toOre(offer.price) * line.quantity;
      entry.has.add(line.ean);
      byStore.set(offer.store.code, entry);
    }
  }

  const stores: StoreTotal[] = [...byStore.values()]
    .map(({ store, ore, has }) => {
      const missing = priced.filter((line) => !has.has(line.ean)).map((line) => line.ean);
      return { store, total: toNok(ore), missing, isComplete: missing.length === 0 };
    })
    .sort(
      (a, b) =>
        a.missing.length - b.missing.length ||
        a.total - b.total ||
        a.store.name.localeCompare(b.store.name, "nb"),
    );

  const complete = stores.filter((store) => store.isComplete);
  const cheapestStore = complete[0] ?? null;
  const priciestComplete = complete.at(-1);

  const cheapestByEan: Record<string, Offer | null> = Object.fromEntries(
    lines.map((line) => [line.ean, cheapestOffer(pricesByEan[line.ean] ?? [])]),
  );

  const picks: SplitPick[] = priced.flatMap((line) => {
    const offer = cheapestByEan[line.ean];
    return offer ? [{ ean: line.ean, quantity: line.quantity, offer }] : [];
  });
  const splitOre = picks.reduce((sum, pick) => sum + toOre(pick.offer.price) * pick.quantity, 0);

  return {
    stores,
    cheapestStore,
    maxSaving:
      cheapestStore && priciestComplete ? toNok(toOre(priciestComplete.total) - toOre(cheapestStore.total)) : 0,
    split: {
      total: toNok(splitOre),
      picks,
      storeCount: new Set(picks.map((pick) => pick.offer.store.code)).size,
      saving: cheapestStore ? toNok(toOre(cheapestStore.total) - splitOre) : 0,
    },
    unpriced,
    cheapestByEan,
  };
}
