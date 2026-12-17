"use client";

import Link from "next/link";
import { ListIcon } from "@/components/ui/icons";
import { useShoppingList } from "@/lib/shopping-list/useShoppingList";

/** Header link to the shopping list, with the number of items on it. */
export function ListNavLink() {
  const count = useShoppingList()?.length ?? 0;

  return (
    <Link
      href="/handleliste"
      className="relative inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-3.5 py-2 text-sm font-medium shadow-card transition hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring"
    >
      <ListIcon className="size-4" />
      Handleliste
      {count > 0 && (
        <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-xs font-semibold tabular-nums text-on-brand">
          {count}
          <span className="sr-only">{count === 1 ? " vare" : " varer"}</span>
        </span>
      )}
    </Link>
  );
}
