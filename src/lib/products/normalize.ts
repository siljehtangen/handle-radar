import type {
  KassalappBulkEntry,
  KassalappEanProduct,
  KassalappSearchProduct,
} from "@/lib/kassalapp/types";
import { storeLogo } from "./storeLogos";
import type {
  Offer,
  PricePoint,
  Product,
  ProductDetails,
  ProductWithOffers,
  Quantity,
  StorePriceHistory,
} from "./types";

type Listing = KassalappSearchProduct | KassalappEanProduct;

const UNIT_LABELS: Record<string, string> = { piece: "stk" };

const numberFormat = new Intl.NumberFormat("nb-NO", { maximumFractionDigits: 2 });

export function formatSize(weight: number | null, unit: string | null): string | null {
  if (!weight || !unit) return null;
  const normalizedUnit = unit.toLowerCase();

  // Prefer "300 g" over "0,3 kg", and "1,5 kg" over "1500 g".
  if (weight < 1 && normalizedUnit === "kg") return `${numberFormat.format(weight * 1000)} g`;
  if (weight >= 1000 && (normalizedUnit === "g" || normalizedUnit === "ml")) {
    return `${numberFormat.format(weight / 1000)} ${normalizedUnit === "g" ? "kg" : "l"}`;
  }
  return `${numberFormat.format(weight)} ${UNIT_LABELS[normalizedUnit] ?? normalizedUnit}`;
}

/** Each Kassalapp weight unit as a multiple of a base unit. */
const BASE_UNITS: Record<string, { unit: Quantity["unit"]; factor: number }> = {
  g: { unit: "kg", factor: 0.001 },
  kg: { unit: "kg", factor: 1 },
  ml: { unit: "l", factor: 0.001 },
  cl: { unit: "l", factor: 0.01 },
  dl: { unit: "l", factor: 0.1 },
  l: { unit: "l", factor: 1 },
  piece: { unit: "stk", factor: 1 },
  stk: { unit: "stk", factor: 1 },
};

/** "500", "g" → 0.5 kg. Null when the size is missing or in an unknown unit. */
export function parseQuantity(weight: number | null, unit: string | null): Quantity | null {
  if (!weight || weight <= 0 || !unit) return null;
  const base = BASE_UNITS[unit.toLowerCase()];
  if (!base) return null;
  return { amount: weight * base.factor, unit: base.unit };
}

function mostSpecificCategory(listing: Listing): string | null {
  const categories = listing.category ?? [];
  return categories.at(-1)?.name ?? null;
}

/**
 * Picks the listing that best describes the product: one with a picture,
 * and among those the most recently updated one.
 */
function pickRepresentative<T extends Listing>(listings: T[], checkedAt: (l: T) => string): T {
  return [...listings].sort((a, b) => {
    const imageDiff = Number(Boolean(b.image)) - Number(Boolean(a.image));
    if (imageDiff !== 0) return imageDiff;
    return checkedAt(b).localeCompare(checkedAt(a));
  })[0];
}

function toProduct(ean: string, listing: Listing): Product {
  return {
    ean,
    name: listing.name?.trim() || "Ukjent produkt",
    brand: listing.brand?.trim() || null,
    image: listing.image || null,
    size: formatSize(listing.weight, listing.weight_unit),
    quantity: parseQuantity(listing.weight, listing.weight_unit),
    category: mostSpecificCategory(listing),
  };
}

/** A store can have several listings of one EAN: keep only its newest price. */
function latestOfferPerStore(offers: Offer[]): Offer[] {
  const byStore = new Map<string, Offer>();
  for (const offer of offers) {
    const existing = byStore.get(offer.store.code);
    if (!existing || offer.checkedAt > existing.checkedAt) {
      byStore.set(offer.store.code, offer);
    }
  }
  return [...byStore.values()];
}

// --- Search (`GET /products`) -------------------------------------------------

function searchListingCheckedAt(listing: KassalappSearchProduct): string {
  // `updated_at` changes for reasons other than price checks, so prefer the
  // newest point in the price history, which is when the price was observed.
  return listing.price_history?.[0]?.date ?? listing.updated_at ?? "";
}

function searchListingToOffer(listing: KassalappSearchProduct): Offer | null {
  const checkedAt = searchListingCheckedAt(listing);
  if (!listing.store || listing.current_price == null || !checkedAt) return null;
  return {
    store: { code: listing.store.code, name: listing.store.name, logo: listing.store.logo },
    price: listing.current_price,
    checkedAt,
    url: listing.url,
  };
}

/**
 * Groups per-store search rows into one entry per product (EAN), keeping the
 * API's relevance order.
 */
export function groupSearchListings(listings: KassalappSearchProduct[]): ProductWithOffers[] {
  const groups = new Map<string, KassalappSearchProduct[]>();
  for (const listing of listings) {
    if (!listing.ean) continue;
    const group = groups.get(listing.ean);
    if (group) group.push(listing);
    else groups.set(listing.ean, [listing]);
  }

  return [...groups].map(([ean, group]) => ({
    product: toProduct(ean, pickRepresentative(group, searchListingCheckedAt)),
    offers: latestOfferPerStore(
      group.map(searchListingToOffer).filter((offer): offer is Offer => offer !== null),
    ),
  }));
}

// --- Product lookup (`GET /products/ean/{ean}`) -------------------------------

function eanListingCheckedAt(listing: KassalappEanProduct): string {
  return listing.current_price?.date ?? "";
}

function eanListingToOffer(listing: KassalappEanProduct): Offer | null {
  if (!listing.store || !listing.current_price) return null;
  return {
    store: { code: listing.store.code, name: listing.store.name, logo: listing.store.logo },
    price: listing.current_price.price,
    checkedAt: listing.current_price.date,
    url: listing.url,
  };
}

function toPricePoints(listing: KassalappEanProduct): PricePoint[] {
  return (listing.price_history ?? [])
    .filter((point) => Number.isFinite(point.price) && point.price > 0 && Boolean(point.date))
    .map((point) => ({ price: point.price, date: point.date }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

/**
 * One history per store, taken from the same listing as the store's current
 * price so the chart and the price list always agree.
 */
function historyPerStore(listings: KassalappEanProduct[]): StorePriceHistory[] {
  const newestListing = new Map<string, KassalappEanProduct>();
  for (const listing of listings) {
    if (!listing.store || !listing.current_price) continue;
    const existing = newestListing.get(listing.store.code);
    if (!existing || eanListingCheckedAt(listing) > eanListingCheckedAt(existing)) {
      newestListing.set(listing.store.code, listing);
    }
  }

  const histories: StorePriceHistory[] = [];
  for (const listing of newestListing.values()) {
    const points = toPricePoints(listing);
    if (!listing.store || points.length === 0) continue;
    const { code, name, logo } = listing.store;
    histories.push({ store: { code, name, logo }, points });
  }
  return histories;
}

export function normalizeEanListings(
  ean: string,
  listings: KassalappEanProduct[],
): ProductDetails | null {
  if (listings.length === 0) return null;
  return {
    product: toProduct(ean, pickRepresentative(listings, eanListingCheckedAt)),
    offers: latestOfferPerStore(
      listings.map(eanListingToOffer).filter((offer): offer is Offer => offer !== null),
    ),
    history: historyPerStore(listings),
  };
}

// --- Bulk prices (`POST /products/prices-bulk`) -------------------------------

function parsePrice(value: string | number | null): number | null {
  if (value === null) return null;
  const price = typeof value === "number" ? value : Number.parseFloat(value);
  return Number.isFinite(price) && price > 0 ? price : null;
}

/** Maps every requested EAN to its offers; EANs the API didn't return get none. */
export function normalizeBulkEntries(
  eans: string[],
  entries: KassalappBulkEntry[],
): Record<string, Offer[]> {
  const offersByEan: Record<string, Offer[]> = Object.fromEntries(eans.map((ean) => [ean, []]));

  for (const entry of entries) {
    const offers: Offer[] = [];
    for (const store of entry.stores) {
      const price = parsePrice(store.current_price);
      if (price === null || !store.last_checked) continue;
      offers.push({
        store: { code: store.store, name: store.name, logo: storeLogo(store.store) },
        price,
        checkedAt: store.last_checked,
        url: null,
      });
    }
    offersByEan[entry.ean] = latestOfferPerStore([...(offersByEan[entry.ean] ?? []), ...offers]);
  }

  return offersByEan;
}
