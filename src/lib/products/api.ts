import "server-only";

import { cacheLife } from "next/cache";
import { KassalappError, kassalappGet, kassalappPost, type KassalappErrorKind } from "@/lib/kassalapp/client";
import type {
  KassalappBulkResponse,
  KassalappEanResponse,
  KassalappSearchResponse,
} from "@/lib/kassalapp/types";
import { groupSearchListings, normalizeBulkEntries, normalizeEanListings } from "./normalize";
import type { Offer, ProductDetails, ProductWithOffers } from "./types";

/** Rows per search request. One product appears once per store. */
const SEARCH_PAGE_SIZE = 100;
const MAX_SEARCH_RESULTS = 30;

export type ApiResult<T> = { ok: true; data: T } | { ok: false; error: KassalappErrorKind };

/**
 * Converts thrown errors into a result value. Kept outside the cached functions
 * on purpose: errors are never cached, so a temporary rate limit or outage
 * doesn't get stuck in the cache.
 */
async function toResult<T>(promise: Promise<T>): Promise<ApiResult<T>> {
  try {
    return { ok: true, data: await promise };
  } catch (error) {
    if (error instanceof KassalappError) {
      if (error.kind !== "not-found") console.error(error);
      return { ok: false, error: error.kind };
    }
    console.error(error);
    return { ok: false, error: "unavailable" };
  }
}

async function fetchSearch(query: string): Promise<ProductWithOffers[]> {
  "use cache";
  cacheLife("prices");

  const response = await kassalappGet<KassalappSearchResponse>("/products", {
    search: query,
    size: SEARCH_PAGE_SIZE,
  });
  return groupSearchListings(response.data).slice(0, MAX_SEARCH_RESULTS);
}

async function fetchProduct(ean: string): Promise<ProductDetails | null> {
  "use cache";
  cacheLife("prices");

  const response = await kassalappGet<KassalappEanResponse>(`/products/ean/${ean}`);
  return normalizeEanListings(ean, response.data.products);
}

/** `eans` must be sorted and unique, so equal lists share one cache entry. */
async function fetchBulkPrices(eans: string[]): Promise<Record<string, Offer[]>> {
  "use cache";
  cacheLife("prices");

  const response = await kassalappPost<KassalappBulkResponse>("/products/prices-bulk", { eans });
  return normalizeBulkEntries(eans, response.data);
}

/** Largest number of products the bulk endpoint is asked about in one call. */
export const MAX_BULK_EANS = 100;

/** Current prices for many products in a single API call. */
export function getBulkPrices(eans: string[]): Promise<ApiResult<Record<string, Offer[]>>> {
  const unique = [...new Set(eans)].sort().slice(0, MAX_BULK_EANS);
  return toResult(fetchBulkPrices(unique));
}

export function searchProducts(query: string): Promise<ApiResult<ProductWithOffers[]>> {
  return toResult(fetchSearch(query.toLocaleLowerCase("nb")));
}

export function getProduct(ean: string): Promise<ApiResult<ProductDetails | null>> {
  return toResult(fetchProduct(ean));
}
