import type { Offer } from "./types";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Prices checked within this many days are shown as fresh. */
export const FRESH_WITHIN_DAYS = 2;
/** Prices older than this are treated as outdated and never win "cheapest". */
export const OUTDATED_AFTER_DAYS = 30;

export type Freshness = "fresh" | "aging" | "outdated";

export function getFreshness(checkedAt: string, now: Date): Freshness {
  const ageMs = now.getTime() - new Date(checkedAt).getTime();
  if (ageMs <= FRESH_WITHIN_DAYS * DAY_MS) return "fresh";
  if (ageMs <= OUTDATED_AFTER_DAYS * DAY_MS) return "aging";
  return "outdated";
}

export interface RankedOffer extends Offer {
  freshness: Freshness;
  isCheapest: boolean;
  /** How much more this offer costs than the cheapest one, in NOK. */
  overCheapest: number;
}

export interface Comparison {
  /** Offers with a reasonably recent price, cheapest first. */
  current: RankedOffer[];
  /** Offers whose price hasn't been checked in a long time, cheapest first. */
  outdated: RankedOffer[];
  /** All offers sharing the lowest price (ties are possible). */
  cheapest: RankedOffer[];
  /**
   * Whether the cheapest price comes from current prices, or only from outdated
   * ones because no store has a recent price.
   */
  basis: "current" | "outdated" | "none";
  /** Difference between the most and least expensive offer in the basis set. */
  maxSaving: number;
}

/** Compare in øre to avoid floating point surprises like 19.9 !== 19.90000001. */
const toOre = (nok: number) => Math.round(nok * 100);

function rank(
  offers: Offer[],
  now: Date,
  cheapestOre: number | null,
  canBeCheapest: boolean,
): RankedOffer[] {
  return offers
    .map((offer) => {
      const ore = toOre(offer.price);
      return {
        ...offer,
        freshness: getFreshness(offer.checkedAt, now),
        isCheapest: canBeCheapest && ore === cheapestOre,
        overCheapest: cheapestOre === null ? 0 : (ore - cheapestOre) / 100,
      };
    })
    .sort((a, b) => a.price - b.price || a.store.name.localeCompare(b.store.name, "nb"));
}

/**
 * The offers to list: only current ones by default, or everything ranked
 * together by price when the user has chosen to include outdated prices.
 */
export function visibleOffers(comparison: Comparison, includeOutdated: boolean): RankedOffer[] {
  if (!includeOutdated) return comparison.current;
  return [...comparison.current, ...comparison.outdated].sort(
    (a, b) => a.price - b.price || Number(a.freshness === "outdated") - Number(b.freshness === "outdated"),
  );
}

/** Outdated offers that were cheaper than today's cheapest price. */
export function cheaperOutdatedOffers(comparison: Comparison): RankedOffer[] {
  if (comparison.basis !== "current") return [];
  return comparison.outdated.filter((offer) => offer.overCheapest < 0);
}

export function compareOffers(offers: Offer[], now: Date): Comparison {
  const recent = offers.filter((o) => getFreshness(o.checkedAt, now) !== "outdated");
  const stale = offers.filter((o) => getFreshness(o.checkedAt, now) === "outdated");

  const basis = recent.length > 0 ? "current" : stale.length > 0 ? "outdated" : "none";
  const basisPrices = (basis === "current" ? recent : stale).map((o) => toOre(o.price));
  const cheapestOre = basisPrices.length > 0 ? Math.min(...basisPrices) : null;
  const mostExpensiveOre = basisPrices.length > 0 ? Math.max(...basisPrices) : null;

  const current = rank(recent, now, cheapestOre, true);
  // Outdated offers only compete for "cheapest" when no store has a recent price.
  const outdated = rank(stale, now, cheapestOre, basis === "outdated");

  return {
    current,
    outdated,
    cheapest: [...current, ...outdated].filter((o) => o.isCheapest),
    basis,
    maxSaving:
      cheapestOre === null || mostExpensiveOre === null ? 0 : (mostExpensiveOre - cheapestOre) / 100,
  };
}
