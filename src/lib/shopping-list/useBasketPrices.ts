"use client";

import { useEffect, useState } from "react";
import type { BasketPricesResponse } from "./types";

interface Loaded {
  key: string;
  attempt: number;
  response: BasketPricesResponse;
}

const UNAVAILABLE: BasketPricesResponse = { ok: false, error: "unavailable" };

function isBasketPricesResponse(value: unknown): value is BasketPricesResponse {
  return typeof value === "object" && value !== null && typeof (value as { ok?: unknown }).ok === "boolean";
}

/**
 * Fetches current prices for the given EANs from `/api/priser`. Refetches only
 * when the set of products changes (not when quantities do). While a new
 * request runs, the previous response is kept so the page doesn't blank out.
 */
export function useBasketPrices(eans: string[]) {
  const key = [...new Set(eans)].sort().join(",");
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    if (!key) return;
    const controller = new AbortController();

    fetch(`/api/priser?ean=${encodeURIComponent(key)}`, { signal: controller.signal })
      .then(async (response) => {
        const body: unknown = await response.json();
        return isBasketPricesResponse(body) ? body : UNAVAILABLE;
      })
      .catch(() => UNAVAILABLE)
      .then((response) => {
        if (!controller.signal.aborted) setLoaded({ key, attempt, response });
      });

    return () => controller.abort();
  }, [key, attempt]);

  return {
    response: loaded?.response ?? null,
    isLoading: key !== "" && (loaded?.key !== key || loaded.attempt !== attempt),
    retry: () => setAttempt((current) => current + 1),
  };
}
