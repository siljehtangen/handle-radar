import { describe, expect, it } from "vitest";
import type { Offer } from "@/lib/products/types";
import { compareBasket } from "./basket";

function offer(code: string, price: number): Offer {
  return {
    store: { code, name: code, logo: null },
    price,
    checkedAt: "2026-12-17T08:00:00Z",
    url: null,
  };
}

describe("compareBasket", () => {
  const prices = {
    melk: [offer("ODA", 19.5), offer("MENY", 21.9), offer("SPAR", 21.9)],
    egg: [offer("ODA", 49.9), offer("MENY", 44.9), offer("SPAR", 46.9)],
    smor: [offer("MENY", 59.9), offer("SPAR", 57.9)],
  };

  it("finds the cheapest store that has everything, counting quantities", () => {
    const result = compareBasket(
      [
        { ean: "melk", quantity: 2 },
        { ean: "egg", quantity: 1 },
        { ean: "smor", quantity: 1 },
      ],
      prices,
    );

    // MENY: 2×21.9 + 44.9 + 59.9 = 148.6, SPAR: 2×21.9 + 46.9 + 57.9 = 148.6 → tie, sorted by name.
    expect(result.stores.map((s) => [s.store.code, s.total, s.isComplete])).toEqual([
      ["MENY", 148.6, true],
      ["SPAR", 148.6, true],
      ["ODA", 88.9, false],
    ]);
    expect(result.cheapestStore?.store.code).toBe("MENY");
    expect(result.maxSaving).toBe(0);
    expect(result.stores[2].missing).toEqual(["smor"]);
  });

  it("works out the total when buying each item where it is cheapest", () => {
    const result = compareBasket(
      [
        { ean: "melk", quantity: 2 },
        { ean: "egg", quantity: 1 },
        { ean: "smor", quantity: 1 },
      ],
      prices,
    );

    // ODA melk 2×19.5 + MENY egg 44.9 + SPAR smør 57.9 = 141.8
    expect(result.split.total).toBe(141.8);
    expect(result.split.saving).toBe(6.8);
    expect(result.split.storeCount).toBe(3);
    expect(result.cheapestByEan.melk?.store.code).toBe("ODA");
  });

  it("reports the saving between the cheapest and priciest complete store", () => {
    const result = compareBasket([{ ean: "melk", quantity: 3 }], prices);

    expect(result.cheapestStore?.store.code).toBe("ODA");
    expect(result.maxSaving).toBeCloseTo(7.2);
  });

  it("leaves out items no store has a price for, instead of making every store incomplete", () => {
    const result = compareBasket(
      [
        { ean: "melk", quantity: 1 },
        { ean: "ukjent", quantity: 1 },
      ],
      prices,
    );

    expect(result.unpriced).toEqual(["ukjent"]);
    expect(result.cheapestStore?.store.code).toBe("ODA");
    expect(result.cheapestByEan.ukjent).toBeNull();
  });

  it("has no cheapest store when no store has everything", () => {
    const result = compareBasket(
      [
        { ean: "a", quantity: 1 },
        { ean: "b", quantity: 1 },
      ],
      { a: [offer("ODA", 10)], b: [offer("MENY", 10)] },
    );

    expect(result.cheapestStore).toBeNull();
    expect(result.stores.every((s) => !s.isComplete)).toBe(true);
  });

  it("adds money up without floating point drift", () => {
    const result = compareBasket([{ ean: "x", quantity: 3 }], { x: [offer("A", 0.1)] });
    expect(result.stores[0].total).toBe(0.3);
  });

  it("handles an empty list", () => {
    const result = compareBasket([], {});
    expect(result.stores).toEqual([]);
    expect(result.cheapestStore).toBeNull();
    expect(result.split.total).toBe(0);
  });
});
