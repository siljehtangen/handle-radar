"use client";

import Link from "next/link";
import type { MouseEvent } from "react";
import { cn } from "@/lib/cn";
import { SORT_OPTIONS, type SortOrder } from "@/lib/products/sort";
import { searchHref, useSearch } from "./SearchProvider";

/** Segmented control for ordering search results. Each option is a real link. */
export function SortControl({ query, active }: { query: string; active: SortOrder }) {
  const { search } = useSearch();

  function handleClick(event: MouseEvent<HTMLAnchorElement>, sort: SortOrder) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    search(query, { sort, replace: true });
  }

  return (
    <nav aria-label="Sortering" className="flex items-center gap-2 text-sm">
      <span className="hidden text-muted sm:inline">Sorter:</span>
      <ul className="flex rounded-xl border border-border bg-surface p-0.5 shadow-card">
        {SORT_OPTIONS.map((option) => {
          const isActive = option.value === active;
          return (
            <li key={option.value}>
              <Link
                href={searchHref(query, option.value)}
                onClick={(event) => handleClick(event, option.value)}
                scroll={false}
                aria-current={isActive ? "true" : undefined}
                className={cn(
                  "block whitespace-nowrap rounded-[10px] px-3 py-1.5 font-medium transition",
                  "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring",
                  isActive ? "bg-brand text-on-brand" : "text-muted hover:text-foreground",
                )}
              >
                {option.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
