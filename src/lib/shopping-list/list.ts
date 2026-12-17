import { isValidEan } from "@/lib/products/query";
import type { ListItem, ListProduct } from "./types";

export const MAX_LIST_ITEMS = 50;
export const MAX_QUANTITY = 99;

const clampQuantity = (quantity: number) => Math.min(MAX_QUANTITY, Math.max(0, Math.floor(quantity)));

/** Adds a product, or one more of it if it's already on the list. */
export function addToList(list: ListItem[], product: ListProduct): ListItem[] {
  const existing = list.find((item) => item.ean === product.ean);
  if (existing) return setQuantity(list, product.ean, existing.quantity + 1);
  if (list.length >= MAX_LIST_ITEMS) return list;
  return [...list, { ...product, quantity: 1 }];
}

/** Sets how many of a product to buy; zero removes it. */
export function setQuantity(list: ListItem[], ean: string, quantity: number): ListItem[] {
  const next = clampQuantity(quantity);
  if (next === 0) return list.filter((item) => item.ean !== ean);
  return list.map((item) => (item.ean === ean ? { ...item, quantity: next } : item));
}

function isListItem(value: unknown): value is ListItem {
  if (typeof value !== "object" || value === null) return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.ean === "string" &&
    isValidEan(item.ean) &&
    typeof item.name === "string" &&
    (item.image === null || typeof item.image === "string") &&
    (item.size === null || typeof item.size === "string") &&
    typeof item.quantity === "number" &&
    item.quantity >= 1
  );
}

/**
 * Reads a stored list defensively: storage can hold anything (old formats,
 * manual edits), and a broken list must never break the page.
 */
export function parseStoredList(raw: string | null): ListItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const items: ListItem[] = [];
    for (const value of parsed) {
      if (!isListItem(value) || items.some((item) => item.ean === value.ean)) continue;
      items.push({ ...value, quantity: clampQuantity(value.quantity) || 1 });
      if (items.length === MAX_LIST_ITEMS) break;
    }
    return items;
  } catch {
    return [];
  }
}
