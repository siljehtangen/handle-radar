import { describe, expect, it } from "vitest";
import { formatList, formatMonthYear, formatPrice, formatUpdated } from "./format";
import { normalizeQuery, isValidEan } from "./products/query";

// Normalise non-breaking spaces that Intl inserts, so assertions stay readable.
const plain = (text: string) => text.replace(/\s/g, " ");

describe("formatPrice", () => {
  it("formats Norwegian kroner", () => {
    expect(plain(formatPrice(19.9))).toBe("19,90 kr");
    expect(plain(formatPrice(1234.5))).toBe("1 234,50 kr");
  });
});

describe("formatUpdated", () => {
  const now = new Date("2026-12-13T12:00:00Z"); // 13:00 in Oslo

  it("shows the time for prices checked today (Oslo time)", () => {
    expect(formatUpdated("2026-12-13T08:10:00Z", now)).toBe("i dag kl. 09:10");
  });

  it("uses calendar days in Norway, not 24 hour periods", () => {
    // 23:30 UTC on the 12th is already the 13th in Oslo.
    expect(formatUpdated("2026-12-12T23:30:00Z", now)).toMatch(/^i dag/);
    expect(formatUpdated("2026-12-12T20:00:00Z", now)).toBe("i går");
  });

  it("falls back to coarser units for old prices", () => {
    expect(formatUpdated("2026-12-08T12:00:00Z", now)).toBe("for 5 dager siden");
    expect(formatUpdated("2026-09-01T12:00:00Z", now)).toBe("for 3 måneder siden");
    expect(formatUpdated("2023-04-14T07:00:00Z", now)).toBe("for 3 år siden");
  });
});

describe("formatMonthYear", () => {
  it("formats month and year in Norwegian", () => {
    expect(formatMonthYear("2023-04-14T07:00:00Z")).toBe("april 2023");
  });
});

describe("formatList", () => {
  it("joins names the Norwegian way", () => {
    expect(formatList(["Kiwi"])).toBe("Kiwi");
    expect(formatList(["Kiwi", "Coop", "Meny"])).toBe("Kiwi, Coop og Meny");
  });
});

describe("normalizeQuery", () => {
  it("trims, collapses whitespace and takes the first value", () => {
    expect(normalizeQuery("  lett   melk ")).toBe("lett melk");
    expect(normalizeQuery(["egg", "melk"])).toBe("egg");
    expect(normalizeQuery(undefined)).toBe("");
  });
});

describe("isValidEan", () => {
  it("accepts numeric codes and rejects anything else", () => {
    expect(isValidEan("7038010001642")).toBe(true);
    expect(isValidEan("abc")).toBe(false);
    expect(isValidEan("../../admin")).toBe(false);
  });
});
