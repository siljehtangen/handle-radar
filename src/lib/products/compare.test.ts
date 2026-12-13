import { describe, expect, it } from "vitest";
import { cheaperOutdatedOffers, compareOffers, getFreshness, visibleOffers } from "./compare";
import type { Offer } from "./types";

const NOW = new Date("2026-12-13T12:00:00Z");

function daysAgo(days: number): string {
  return new Date(NOW.getTime() - days * 86_400_000).toISOString();
}

function offer(code: string, price: number, checkedDaysAgo = 0): Offer {
  return {
    store: { code, name: code, logo: null },
    price,
    checkedAt: daysAgo(checkedDaysAgo),
    url: null,
  };
}

describe("getFreshness", () => {
  it.each([
    [0, "fresh"],
    [2, "fresh"],
    [3, "aging"],
    [30, "aging"],
    [31, "outdated"],
  ] as const)("a price checked %i days ago is %s", (days, expected) => {
    expect(getFreshness(daysAgo(days), NOW)).toBe(expected);
  });
});

describe("compareOffers", () => {
  it("sorts current offers cheapest first and marks the cheapest", () => {
    const result = compareOffers([offer("MENY", 22.2), offer("ODA", 19.9), offer("SPAR", 23.5)], NOW);

    expect(result.basis).toBe("current");
    expect(result.current.map((o) => o.store.code)).toEqual(["ODA", "MENY", "SPAR"]);
    expect(result.cheapest.map((o) => o.store.code)).toEqual(["ODA"]);
    expect(result.maxSaving).toBeCloseTo(3.6);
    expect(result.current[1].overCheapest).toBeCloseTo(2.3);
  });

  it("never lets an outdated price win over a current one", () => {
    const result = compareOffers([offer("KIWI", 17.4, 600), offer("ODA", 19.5, 0)], NOW);

    expect(result.cheapest.map((o) => o.store.code)).toEqual(["ODA"]);
    expect(result.outdated.map((o) => o.store.code)).toEqual(["KIWI"]);
    expect(result.outdated[0].isCheapest).toBe(false);
    expect(result.outdated[0].overCheapest).toBeCloseTo(-2.1);
  });

  it("falls back to outdated prices when nothing recent exists", () => {
    const result = compareOffers([offer("COOP", 26.5, 400), offer("KIWI", 25, 500)], NOW);

    expect(result.basis).toBe("outdated");
    expect(result.cheapest.map((o) => o.store.code)).toEqual(["KIWI"]);
  });

  it("reports every store that shares the lowest price", () => {
    const result = compareOffers([offer("B", 19.9), offer("A", 19.9), offer("C", 21)], NOW);

    expect(result.cheapest.map((o) => o.store.code)).toEqual(["A", "B"]);
  });

  it("is not fooled by floating point noise", () => {
    const result = compareOffers([offer("A", 0.1 + 0.2), offer("B", 0.3)], NOW);

    expect(result.cheapest).toHaveLength(2);
    expect(result.maxSaving).toBe(0);
  });

  it("handles a product without offers", () => {
    const result = compareOffers([], NOW);

    expect(result.basis).toBe("none");
    expect(result.cheapest).toEqual([]);
    expect(result.maxSaving).toBe(0);
  });
});

describe("visibleOffers", () => {
  const comparison = compareOffers(
    [offer("MENY", 22.2), offer("KIWI", 17.4, 600), offer("ODA", 19.5), offer("COOP", 25, 700)],
    NOW,
  );

  it("hides outdated offers by default", () => {
    expect(visibleOffers(comparison, false).map((o) => o.store.code)).toEqual(["ODA", "MENY"]);
  });

  it("ranks outdated offers together with current ones when included", () => {
    expect(visibleOffers(comparison, true).map((o) => o.store.code)).toEqual([
      "KIWI",
      "ODA",
      "MENY",
      "COOP",
    ]);
  });

  it("puts a current offer before an outdated one at the same price", () => {
    const tie = compareOffers([offer("KIWI", 19.5, 600), offer("ODA", 19.5)], NOW);
    expect(visibleOffers(tie, true).map((o) => o.store.code)).toEqual(["ODA", "KIWI"]);
  });
});

describe("cheaperOutdatedOffers", () => {
  it("finds old prices lower than today's cheapest", () => {
    const comparison = compareOffers([offer("ODA", 19.5), offer("KIWI", 17.4, 600), offer("COOP", 25, 700)], NOW);
    expect(cheaperOutdatedOffers(comparison).map((o) => o.store.code)).toEqual(["KIWI"]);
  });

  it("is empty when there are no current prices to compare with", () => {
    const comparison = compareOffers([offer("KIWI", 17.4, 600)], NOW);
    expect(cheaperOutdatedOffers(comparison)).toEqual([]);
  });
});
