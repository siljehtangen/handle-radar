import { describe, expect, it } from "vitest";
import { parseSort, sortResults } from "./sort";
import type { ProductWithOffers, Quantity } from "./types";
import { describeUnitPrice, formatUnitPrice } from "./unitPrice";

const now = new Date("2026-12-17T12:00:00Z");

function item(name: string, price: number | null, quantity: Quantity | null, checkedAt = "2026-12-17T08:00:00Z"): ProductWithOffers {
  return {
    product: { ean: name, name, brand: null, image: null, size: null, quantity, category: null },
    offers:
      price === null
        ? []
        : [{ store: { code: "ODA_NO", name: "Oda", logo: null }, price, checkedAt, url: null }],
  };
}

const names = (items: ProductWithOffers[]) => items.map((i) => i.product.name);

describe("parseSort", () => {
  it("accepts known orders and falls back to relevance", () => {
    expect(parseSort("enhetspris")).toBe("enhetspris");
    expect(parseSort(["pris", "relevans"])).toBe("pris");
    expect(parseSort("billigst")).toBe("relevans");
    expect(parseSort(undefined)).toBe("relevans");
  });
});

describe("sortResults", () => {
  const items = [
    item("Melk 1 l", 21.9, { amount: 1, unit: "l" }),
    item("Melk 0,5 l", 14.9, { amount: 0.5, unit: "l" }),
    item("Ost 500 g", 69.9, { amount: 0.5, unit: "kg" }),
    item("Uten størrelse", 9.9, null),
    item("Uten pris", null, { amount: 1, unit: "l" }),
    item("Melk 1,75 l", 32.9, { amount: 1.75, unit: "l" }),
  ];

  it("keeps the API order for relevance", () => {
    expect(sortResults(items, "relevans", now, false)).toBe(items);
  });

  it("sorts by the shown price, products without a price last", () => {
    expect(names(sortResults(items, "pris", now, false))).toEqual([
      "Uten størrelse",
      "Melk 0,5 l",
      "Melk 1 l",
      "Melk 1,75 l",
      "Ost 500 g",
      "Uten pris",
    ]);
  });

  it("sorts by price per unit, most common unit first, unknown sizes last", () => {
    expect(names(sortResults(items, "enhetspris", now, false))).toEqual([
      "Melk 1,75 l", // 18,80 kr/l
      "Melk 1 l", // 21,90 kr/l
      "Melk 0,5 l", // 29,80 kr/l
      "Ost 500 g", // 139,80 kr/kg
      "Uten størrelse",
      "Uten pris",
    ]);
  });

  it("treats outdated prices as no price unless they are shown", () => {
    const old = item("Gammel", 5, { amount: 1, unit: "l" }, "2023-04-14T07:00:00Z");
    const fresh = item("Fersk", 20, { amount: 1, unit: "l" });
    expect(names(sortResults([old, fresh], "pris", now, false))).toEqual(["Fersk", "Gammel"]);
    expect(names(sortResults([old, fresh], "pris", now, true))).toEqual(["Gammel", "Fersk"]);
  });
});

/** Intl uses non-breaking spaces; compare with plain ones. */
const plain = (text: string) => text.replace(/\s/g, " ");

describe("formatUnitPrice", () => {
  it("divides by the package contents", () => {
    expect(plain(formatUnitPrice(109, { amount: 0.9, unit: "l" }))).toBe("121,11 kr/l");
    expect(plain(formatUnitPrice(69.9, { amount: 0.5, unit: "kg" }))).toBe("139,80 kr/kg");
    expect(plain(describeUnitPrice(21.9, { amount: 1, unit: "l" }))).toBe("21,90 kr per liter");
  });
});
