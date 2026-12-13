"use client";

import { useRouter } from "next/navigation";
import { createContext, use, useCallback, useMemo, useTransition, type ReactNode } from "react";
import { normalizeQuery } from "@/lib/products/query";

interface SearchContextValue {
  /** True while a search navigation is loading new results. */
  isPending: boolean;
  /**
   * Shows results for `query`. Use `replace` for live typing so every
   * keystroke doesn't become a browser history entry.
   */
  search: (query: string, options?: { replace?: boolean }) => void;
}

const SearchContext = createContext<SearchContextValue | null>(null);

export function searchHref(query: string): string {
  const normalized = normalizeQuery(query);
  return normalized ? `/?q=${encodeURIComponent(normalized)}` : "/";
}

export function SearchProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  const search = useCallback(
    (query: string, { replace = false }: { replace?: boolean } = {}) => {
      const href = searchHref(query);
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
