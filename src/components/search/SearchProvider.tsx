"use client";

import { useRouter } from "next/navigation";
import { createContext, use, useCallback, useMemo, useTransition, type ReactNode } from "react";
import { normalizeQuery } from "@/lib/products/query";
import { DEFAULT_SORT, parseSort, type SortOrder } from "@/lib/products/sort";

interface SearchOptions {
  /** Use for live typing, so every keystroke doesn't become a history entry. */
  replace?: boolean;
  /** Defaults to the sort order currently in the URL, so a new search keeps it. */
  sort?: SortOrder;
}

interface SearchContextValue {
  /** True while a search navigation is loading new results. */
  isPending: boolean;
  /** Shows results for `query`. */
  search: (query: string, options?: SearchOptions) => void;
}

const SearchContext = createContext<SearchContextValue | null>(null);

export function searchHref(query: string, sort: SortOrder = DEFAULT_SORT): string {
  const normalized = normalizeQuery(query);
  if (!normalized) return "/";
  const params = new URLSearchParams({ q: normalized });
  if (sort !== DEFAULT_SORT) params.set("sort", sort);
  return `/?${params}`;
}

/** Read at call time (in event handlers) rather than through a hook, so the
 * provider doesn't make the whole layout depend on search params. */
function currentSort(): SortOrder {
  return parseSort(new URLSearchParams(window.location.search).get("sort") ?? undefined);
}

export function SearchProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const search = useCallback(
    (query: string, { replace = false, sort = currentSort() }: SearchOptions = {}) => {
      const href = searchHref(query, sort);
      startTransition(() => {
        if (replace) router.replace(href, { scroll: false });
        else router.push(href);
      });
    },
    [router],
  );

  const value = useMemo(() => ({ isPending, search }), [isPending, search]);
  return <SearchContext value={value}>{children}</SearchContext>;
}

export function useSearch(): SearchContextValue {
  const context = use(SearchContext);
  if (!context) throw new Error("useSearch must be used inside <SearchProvider>");
  return context;
}
