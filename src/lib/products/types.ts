/** Domain model used by the UI, independent of the Kassalapp wire format. */

export interface Store {
  code: string;
  name: string;
  logo: string | null;
}

export interface Offer {
  store: Store;
  /** Price in NOK. */
  price: number;
  /** ISO timestamp of when the store's price was last checked. */
  checkedAt: string;
  /** Link to the product in the store's own web shop. */
  url: string | null;
}

export interface Product {
  ean: string;
  name: string;
  brand: string | null;
  image: string | null;
  /** Human readable package size, e.g. "1 l" or "500 g". */
  size: string | null;
  category: string | null;
}

export interface ProductWithOffers {
  product: Product;
  offers: Offer[];
}

export interface PricePoint {
  /** Price in NOK. */
  price: number;
  /** ISO timestamp of when the price was observed. */
  date: string;
}

export interface StorePriceHistory {
  store: Store;
  /** Observed prices, oldest first. */
  points: PricePoint[];
}

/** Everything the product page shows: current offers plus recent price history. */
export interface ProductDetails extends ProductWithOffers {
  history: StorePriceHistory[];
}
