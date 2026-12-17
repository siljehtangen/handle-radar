import type { NextRequest } from "next/server";
import type { KassalappErrorKind } from "@/lib/kassalapp/types";
import { getBulkPrices, MAX_BULK_EANS } from "@/lib/products/api";
import { getFreshness } from "@/lib/products/compare";
import { isValidEan } from "@/lib/products/query";
import type { BasketPricesResponse } from "@/lib/shopping-list/types";

const ERROR_STATUS: Record<KassalappErrorKind, number> = {
  "rate-limited": 429,
  "not-found": 404,
  unavailable: 502,
  unauthorized: 500,
  misconfigured: 500,
};

/**
 * Current prices for the products on a shopping list:
 * `GET /api/priser?ean=7038010001918,7038010001642`.
 * Lets the browser get prices without ever seeing the Kassalapp API key.
 */
export async function GET(request: NextRequest): Promise<Response> {
  const eans = (request.nextUrl.searchParams.get("ean") ?? "")
    .split(",")
    .map((ean) => ean.trim())
    .filter(isValidEan);

  if (eans.length === 0 || eans.length > MAX_BULK_EANS) {
    return Response.json({ message: `Send 1–${MAX_BULK_EANS} EAN codes in ?ean=` }, { status: 400 });
  }

  const result = await getBulkPrices(eans);
  if (!result.ok) {
    const body: BasketPricesResponse = { ok: false, error: result.error };
    return Response.json(body, { status: ERROR_STATUS[result.error] });
  }

  const now = new Date();
  const prices = Object.fromEntries(
    Object.entries(result.data).map(([ean, offers]) => [
      ean,
      offers.filter((offer) => getFreshness(offer.checkedAt, now) !== "outdated"),
    ]),
  );

  const body: BasketPricesResponse = { ok: true, generatedAt: now.toISOString(), prices };
  return Response.json(body);
}
