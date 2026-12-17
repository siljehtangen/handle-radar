import { describe, expect, it } from "vitest";
import { priceScale } from "./chart";

describe("priceScale", () => {
  it("adds air around the data and picks round ticks", () => {
    expect(priceScale(26.5, 29.9)).toEqual({ min: 24, max: 32, ticks: [24, 26, 28, 30, 32] });
  });

  it("gives a flat price some room above and below", () => {
    const scale = priceScale(29.9, 29.9);
    expect(scale.min).toBeLessThan(29.9);
    expect(scale.max).toBeGreaterThan(29.9);
    expect(scale.ticks.length).toBeGreaterThanOrEqual(3);
  });

  it("never goes below zero", () => {
    expect(priceScale(0.5, 1.5).min).toBe(0);
  });

  it("keeps decimal ticks free of floating point noise", () => {
    const { ticks } = priceScale(9.9, 10.3);
    for (const tick of ticks) expect(Math.round(tick * 100) / 100).toBe(tick);
    expect(ticks).toContain(10);
  });
});
