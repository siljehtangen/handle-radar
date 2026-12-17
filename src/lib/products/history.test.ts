import { describe, expect, it } from "vitest";
import { buildPriceHistory, HISTORY_WINDOW_DAYS, storesWithChanges } from "./history";
import type { StorePriceHistory } from "./types";

const now = new Date("2026-12-17T12:00:00Z");

function store(code: string, points: Array<[string, number]>): StorePriceHistory {
  return {
    store: { code, name: code, logo: null },
    points: points.map(([date, price]) => ({ date: `${date}T08:00:00Z`, price })),
  };
}

describe("buildPriceHistory", () => {
  it("lines stores up on a shared daily axis, cheapest first", () => {
    const history = buildPriceHistory(
      [
        store("MENY", [
          ["2026-12-14", 28.9],
          ["2026-12-16", 29.5],
          ["2026-12-17", 29.5],
        ]),
        store("ODA", [
          ["2026-12-15", 26.8],
          ["2026-12-17", 26.5],
        ]),
      ],
      now,
    );

    expect(history?.days).toEqual(["2026-12-14", "2026-12-15", "2026-12-16", "2026-12-17"]);
    expect(history?.series.map((s) => s.store.code)).toEqual(["ODA", "MENY"]);

    const [oda, meny] = history?.series ?? [];
    // A price holds until the next observation; nothing before the first one.
    expect(oda.prices).toEqual([null, 26.8, 26.8, 26.5]);
    expect(meny.prices).toEqual([28.9, 28.9, 29.5, 29.5]);
    expect(meny).toMatchObject({ current: 29.5, lowest: 28.9, highest: 29.5, change: 0.6 });
    expect(oda.change).toBe(-0.3);
    expect(history).toMatchObject({ lowest: 26.5, highest: 29.5 });
  });

  it("leaves out stores whose newest price is outdated", () => {
    const history = buildPriceHistory(
      [
        store("KIWI", [
          ["2023-04-13", 21.9],
          ["2023-04-14", 21.9],
        ]),
        store("SPAR", [
          ["2026-12-16", 28.9],
          ["2026-12-17", 28.9],
        ]),
      ],
      now,
    );
    expect(history?.series.map((s) => s.store.code)).toEqual(["SPAR"]);
  });

  it("starts the window with the last price seen before it", () => {
    const history = buildPriceHistory(
      [
        store("JOKER", [
          ["2026-10-01", 31.9],
          ["2026-12-10", 29.9],
        ]),
      ],
      now,
    );

    expect(history?.days).toHaveLength(HISTORY_WINDOW_DAYS - 7);
    expect(history?.days[0]).toBe("2026-11-18");
    expect(history?.days.at(-1)).toBe("2026-12-10");
    expect(history?.series[0].prices[0]).toBe(31.9);
    expect(history?.series[0].change).toBe(-2);
  });

  it("stops a store's line at its last observation", () => {
    const history = buildPriceHistory(
      [
        store("BUNNPRIS", [["2026-12-15", 29.9]]),
        store("SPAR", [
          ["2026-12-15", 28.9],
          ["2026-12-17", 28.9],
        ]),
      ],
      now,
    );
    const bunnpris = history?.series.find((s) => s.store.code === "BUNNPRIS");
    expect(bunnpris?.prices).toEqual([29.9, null, null]);
  });

  it("returns null when there is too little history to chart", () => {
    expect(buildPriceHistory([], now)).toBeNull();
    expect(buildPriceHistory([store("ODA", [["2026-12-17", 26.5]])], now)).toBeNull();
  });
});

describe("storesWithChanges", () => {
  it("finds stores whose price moved, even if it moved back", () => {
    const history = buildPriceHistory(
      [
        store("MENY", [
          ["2026-12-14", 29.5],
          ["2026-12-15", 27.9],
          ["2026-12-16", 29.5],
        ]),
        store("SPAR", [
          ["2026-12-14", 28.9],
          ["2026-12-16", 28.9],
        ]),
      ],
      now,
    );
    expect(history && storesWithChanges(history).map((s) => s.store.code)).toEqual(["MENY"]);
  });
});
