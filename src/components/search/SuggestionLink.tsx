"use client";

import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";
import { searchHref, useSearch } from "./SearchProvider";

/**
 * A real link to a search (so it can be opened in a new tab), which runs the
 * search inside the shared transition on a normal click so results dim while
 * loading.
 */
export function SuggestionLink({
  query,
  className,
  children,
}: {
  query: string;
  className?: string;
  children: ReactNode;
}) {
  const { search } = useSearch();

  function handleClick(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    search(query);
  }

  return (
    <Link href={searchHref(query)} onClick={handleClick} className={className} scroll={false}>
      {children}
    </Link>
  );
}
