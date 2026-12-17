/**
 * Raw response shapes from the Kassalapp API (https://kassal.app/api).
 * Only the fields this app reads are modelled. Everything the API marks as
 * optional in practice is typed as nullable, because the API does return
 * nulls (e.g. a listing with no store or no price).
 */

export type KassalappErrorKind =
  | "misconfigured"
  | "unauthorized"
  | "not-found"
  | "rate-limited"
  | "unavailable";

export interface KassalappStore {
  name: string;
  code: string;
  url: string | null;
  logo: string | null;
}

export interface KassalappCategory {
  id: number;
  depth: number;
  name: string;
}

export interface KassalappPricePoint {
  price: number;
  date: string;
}

interface KassalappProductBase {
  id: number;
  name: string | null;
  brand: string | null;
  vendor: string | null;
  ean: string | null;
  url: string | null;
  image: string | null;
  category: KassalappCategory[] | null;
  weight: number | null;
  weight_unit: string | null;
  store: KassalappStore | null;
  price_history: KassalappPricePoint[] | null;
}

/** A row from `GET /products` (one listing in one store). */
export interface KassalappSearchProduct extends KassalappProductBase {
  current_price: number | null;
  current_unit_price: number | null;
  updated_at: string | null;
}

export interface KassalappSearchResponse {
  data: KassalappSearchProduct[];
}

/** A listing inside `GET /products/ean/{ean}`. */
export interface KassalappEanProduct extends KassalappProductBase {
  current_price: {
    price: number;
    unit_price: number | null;
    date: string;
  } | null;
}

export interface KassalappEanResponse {
  data: {
    ean: string;
    products: KassalappEanProduct[];
  };
}

/**
 * An entry from `POST /products/prices-bulk`. Only stores with a recently
 * checked price are included, and the price is a decimal string.
 */
export interface KassalappBulkEntry {
  ean: string;
  name: string | null;
  stores: Array<{
    store: string;
    name: string;
    current_price: string | number | null;
    last_checked: string | null;
  }>;
}

export interface KassalappBulkResponse {
  data: KassalappBulkEntry[];
}
