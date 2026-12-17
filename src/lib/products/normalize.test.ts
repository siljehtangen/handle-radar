import { describe, expect, it } from "vitest";
import type { KassalappEanProduct, KassalappSearchProduct } from "@/lib/kassalapp/types";
import {
  formatSize,
  groupSearchListings,
  normalizeBulkEntries,
  normalizeEanListings,
  parseQuantity,
} from "./normalize";

const store = (code: string) => ({ code, name: code, url: null, logo: `https://logo/${code}.svg` });

function searchRow(overrides: Partial<KassalappSearchProduct>): KassalappSearchProduct {
  return {
    id: 1,
    name: "Lettmelk 1l",
    brand: "Tine",
    vendor: null,
    ean: "7038010001642",
    url: null,
    image: null,
    category: null,
    weight: null,
    weight_unit: null,
    store: store("ODA_NO"),
    price_history: [{ price: 19.9, date: "2026-12-13T09:00:00Z" }],
    current_price: 19.9,
    current_unit_price: null,
    updated_at: "2026-12-13T10:00:00Z",
    ...overrides,
  };
}

function eanRow(overrides: Partial<KassalappEanProduct>): KassalappEanProduct {
  return {
    id: 1,
    name: "Lettmelk 1l",
    brand: "Tine",
    vendor: null,
    ean: "7038010001642",
    url: null,
    image: null,
    category: null,
    weight: null,
    weight_unit: null,
    store: store("ODA_NO"),
    price_history: null,
    current_price: { price: 19.9, unit_price: null, date: "2026-12-13T09:00:00Z" },
    ...overrides,
  };
}

describe("formatSize", () => {
  it.each([
    [1000, "g", "1 kg"],
    [1500, "ml", "1,5 l"],
    [500, "g", "500 g"],
    [0.3, "kg", "300 g"],
    [1, "l", "1 l"],
    [6, "piece", "6 stk"],
    [null, "g", null],
    [500, null, null],
  ] as const)("%s %s -> %s", (weight, unit, expected) => {
    expect(formatSize(weight, unit)).toBe(expected);
  });
});

describe("parseQuantity", () => {
  it.each([
    [500, "g", { amount: 0.5, unit: "kg" }],
    [1.5, "kg", { amount: 1.5, unit: "kg" }],
    [330, "ml", { amount: 0.33, unit: "l" }],
    [75, "cl", { amount: 0.75, unit: "l" }],
    [1, "L", { amount: 1, unit: "l" }],
    [6, "piece", { amount: 6, unit: "stk" }],
    [0, "g", null],
    [500, null, null],
    [500, "pakke", null],
  ] as const)("%s %s", (weight, unit, expected) => {
    expect(parseQuantity(weight, unit)).toEqual(expected);
  });
});

describe("groupSearchListings", () => {
  it("groups rows by EAN in relevance order and skips unusable rows", () => {
    const result = groupSearchListings([
      searchRow({ ean: "1111", store: store("ODA_NO") }),
      searchRow({ ean: "2222" }),
      searchRow({ ean: "1111", store: store("KIWI"), current_price: 18 }),
      searchRow({ ean: "1111", store: null, current_price: null }),
      searchRow({ ean: null }),
    ]);

    expect(result.map((r) => r.product.ean)).toEqual(["1111", "2222"]);
    expect(result[0].offers.map((o) => o.store.code)).toEqual(["ODA_NO", "KIWI"]);
  });

  it("uses the price history date as the time the price was checked", () => {
    const [result] = groupSearchListings([
      searchRow({
        price_history: [{ price: 19.9, date: "2023-04-14T07:00:00Z" }],
        updated_at: "2026-12-13T10:00:00Z",
      }),
    ]);

    expect(result.offers[0].checkedAt).toBe("2023-04-14T07:00:00Z");
  });

  it("prefers a listing with an image to describe the product", () => {
    const [result] = groupSearchListings([
      searchRow({ name: "TINE MELK LETT", image: null }),
      searchRow({ name: "Tine Lettmelk 1%", image: "https://img/1.png", store: store("KIWI") }),
    ]);

    expect(result.product.name).toBe("Tine Lettmelk 1%");
    expect(result.product.image).toBe("https://img/1.png");
  });
});

describe("normalizeEanListings", () => {
  it("keeps only the newest price per store", () => {
    const result = normalizeEanListings("7038010001642", [
      eanRow({ current_price: { price: 25, unit_price: null, date: "2024-01-01T00:00:00Z" } }),
      eanRow({ current_price: { price: 19.9, unit_price: null, date: "2026-12-13T09:00:00Z" } }),
      eanRow({ store: null, current_price: null }),
    ]);

    expect(result?.offers).toHaveLength(1);
    expect(result?.offers[0].price).toBe(19.9);
  });

  it("returns null when the product is unknown", () => {
    expect(normalizeEanListings("123", [])).toBeNull();
  });

  it("takes each store's history from its newest listing, oldest point first", () => {
    const result = normalizeEanListings("7038010001642", [
      eanRow({
        current_price: { price: 25, unit_price: null, date: "2024-01-01T00:00:00Z" },
        price_history: [{ price: 25, date: "2024-01-01T00:00:00Z" }],
      }),
      eanRow({
        current_price: { price: 19.9, unit_price: null, date: "2026-12-13T09:00:00Z" },
        price_history: [
          { price: 19.9, date: "2026-12-13T09:00:00Z" },
          { price: 0, date: "2026-12-12T09:00:00Z" },
          { price: 21.9, date: "2026-12-11T09:00:00Z" },
        ],
      }),
    ]);

    expect(result?.history).toEqual([
      {
        store: { code: "ODA_NO", name: "ODA_NO", logo: "https://logo/ODA_NO.svg" },
        points: [
          { price: 21.9, date: "2026-12-11T09:00:00Z" },
          { price: 19.9, date: "2026-12-13T09:00:00Z" },
        ],
      },
    ]);
  });
});

describe("normalizeBulkEntries", () => {
  it("parses string prices, adds known logos and keeps every requested EAN", () => {
    const result = normalizeBulkEntries(
      ["1111", "2222"],
      [
        {
          ean: "1111",
          name: "Lettmelk",
          stores: [
            { store: "ODA_NO", name: "Oda", current_price: "19.50", last_checked: "2026-12-17T08:48:27Z" },
            { store: "NEW_STORE", name: "Ny butikk", current_price: 21, last_checked: "2026-12-17T08:00:00Z" },
            { store: "SPAR_NO", name: "SPAR", current_price: null, last_checked: "2026-12-17T08:00:00Z" },
            { store: "MENY_NO", name: "Meny", current_price: "abc", last_checked: "2026-12-17T08:00:00Z" },
          ],
        },
      ],
    );

    expect(result["2222"]).toEqual([]);
    expect(result["1111"]).toEqual([
      {
        store: { code: "ODA_NO", name: "Oda", logo: "https://kassal.app/logos/Oda.svg" },
        price: 19.5,
        checkedAt: "2026-12-17T08:48:27Z",
        url: null,
      },
      {
        store: { code: "NEW_STORE", name: "Ny butikk", logo: null },
        price: 21,
        checkedAt: "2026-12-17T08:00:00Z",
        url: null,
      },
    ]);
  });
});
