import { describe, expect, it } from "vitest";
import { addToList, MAX_LIST_ITEMS, MAX_QUANTITY, parseStoredList, setQuantity } from "./list";
import type { ListItem } from "./types";

const melk = { ean: "7038010001918", name: "Lettmelk", image: null, size: "1 l" };
const egg = { ean: "7039610000318", name: "Egg 12 stk", image: null, size: null };

describe("addToList", () => {
  it("adds a new product with quantity 1", () => {
    expect(addToList([], melk)).toEqual([{ ...melk, quantity: 1 }]);
  });

  it("increases the quantity when the product is already on the list", () => {
    const list = addToList(addToList([], melk), melk);
    expect(list).toEqual([{ ...melk, quantity: 2 }]);
  });

  it("refuses new products when the list is full", () => {
    const full: ListItem[] = Array.from({ length: MAX_LIST_ITEMS }, (_, i) => ({
      ...melk,
      ean: String(10_000_000 + i),
      quantity: 1,
    }));
    expect(addToList(full, egg)).toBe(full);
  });
});

describe("setQuantity", () => {
  const list = [
    { ...melk, quantity: 2 },
    { ...egg, quantity: 1 },
  ];

  it("changes the quantity", () => {
    expect(setQuantity(list, melk.ean, 5)[0].quantity).toBe(5);
  });

  it("removes the item at zero", () => {
    expect(setQuantity(list, melk.ean, 0)).toEqual([{ ...egg, quantity: 1 }]);
  });

  it("caps the quantity", () => {
    expect(setQuantity(list, melk.ean, 1000)[0].quantity).toBe(MAX_QUANTITY);
  });
});

describe("parseStoredList", () => {
  it("reads a valid list", () => {
    const stored = JSON.stringify([{ ...melk, quantity: 3 }]);
    expect(parseStoredList(stored)).toEqual([{ ...melk, quantity: 3 }]);
  });

  it.each([null, "", "not json", "{}", '"text"'])("returns an empty list for %j", (raw) => {
    expect(parseStoredList(raw)).toEqual([]);
  });

  it("drops invalid and duplicate entries", () => {
    const stored = JSON.stringify([
      { ...melk, quantity: 1 },
      { ...melk, quantity: 4 },
      { ...egg, ean: "../admin", quantity: 1 },
      { ...egg, quantity: 0 },
      { name: "missing ean", quantity: 1 },
    ]);
    expect(parseStoredList(stored)).toEqual([{ ...melk, quantity: 1 }]);
  });
});
