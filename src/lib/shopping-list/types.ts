import type { KassalappErrorKind } from "@/lib/kassalapp/types";
import type { Offer } from "@/lib/products/types";

/** What the list remembers about a product, so it can be shown without a lookup. */
export interface ListProduct {
  ean: string;
  name: string;
  image: string | null;
  size: string | null;
}

export interface ListItem extends ListProduct {
  quantity: number;
}

/** Response from `GET /api/priser`. */
export type BasketPricesResponse =
  | {
      ok: true;
      /** When the server compiled the response; the reference point for "updated …" labels. */
      generatedAt: string;
      /** Current (not outdated) offers per EAN. */
      prices: Record<string, Offer[]>;
    }
  | { ok: false; error: KassalappErrorKind };
