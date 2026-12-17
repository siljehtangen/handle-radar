"use client";

import { useSyncExternalStore } from "react";
import { addToList, parseStoredList, setQuantity as setItemQuantity } from "./list";
import type { ListItem, ListProduct } from "./types";

/**
 * The shopping list lives in localStorage: no account needed, and it survives
 * reloads. This module is a tiny external store over it, kept in sync across
 * browser tabs through the `storage` event.
 */
const STORAGE_KEY = "handleradar:handleliste:v1";

let cache: ListItem[] | null = null;
const listeners = new Set<() => void>();

function readList(): ListItem[] {
  if (cache === null) {
    try {
      cache = parseStoredList(window.localStorage.getItem(STORAGE_KEY));
    } catch {
      // Storage can be blocked (e.g. some private modes): start empty.
      cache = [];
    }
  }
  return cache;
}

function writeList(next: ListItem[]) {
  cache = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Keep working in memory if storage is full or blocked.
  }
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const onStorage = (event: StorageEvent) => {
    if (event.key !== STORAGE_KEY) return;
    cache = null;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** On the server (and during hydration) the list is unknown, not empty. */
const getServerSnapshot = () => null;

export const shoppingList = {
  add: (product: ListProduct) => writeList(addToList(readList(), product)),
  setQuantity: (ean: string, quantity: number) => writeList(setItemQuantity(readList(), ean, quantity)),
  remove: (ean: string) => writeList(setItemQuantity(readList(), ean, 0)),
  clear: () => writeList([]),
};

/**
 * The current list, or `null` before it has been read from the browser (so
 * pages can show a placeholder instead of flashing "your list is empty").
 */
export function useShoppingList(): ListItem[] | null {
  return useSyncExternalStore(subscribe, readList, getServerSnapshot);
}
