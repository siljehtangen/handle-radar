import { formatPrice } from "@/lib/format";
import type { BaseUnit, Quantity } from "./types";

/** Price per kg, litre or piece, in NOK. */
export function unitPrice(price: number, quantity: Quantity): number {
  return price / quantity.amount;
}

/** "121,11 kr/l" */
export function formatUnitPrice(price: number, quantity: Quantity): string {
  return `${formatPrice(unitPrice(price, quantity))}/${quantity.unit}`;
}

const UNIT_NAMES: Record<BaseUnit, string> = { kg: "kilo", l: "liter", stk: "stykk" };

/** "121,11 kr per liter" – for screen readers and roomier labels. */
export function describeUnitPrice(price: number, quantity: Quantity): string {
  return `${formatPrice(unitPrice(price, quantity))} per ${UNIT_NAMES[quantity.unit]}`;
}
