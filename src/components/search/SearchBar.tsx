"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { CloseIcon, SearchIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { normalizeQuery } from "@/lib/products/query";
import { useSearch } from "./SearchProvider";

const LIVE_SEARCH_DELAY_MS = 350;
const MIN_LIVE_QUERY_LENGTH = 2;

interface SearchBarProps {
  /** The query currently shown in the URL. */
  initialQuery?: string;
  /** Search while typing (on the results page) instead of only on submit. */
  live?: boolean;
  size?: "large" | "compact";
  autoFocus?: boolean;
}

export function SearchBar({
  initialQuery = "",
  live = false,
  size = "large",
  autoFocus = false,
}: SearchBarProps) {
  const { search, isPending } = useSearch();
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const [value, setValue] = useState(initialQuery);
  const [isFocused, setIsFocused] = useState(false);
  const [syncedQuery, setSyncedQuery] = useState(initialQuery);

  // The URL changed from outside the field (a suggestion, back button): mirror
  // it, unless the user is typing, in which case the field is the source of truth.
  if (initialQuery !== syncedQuery) {
    setSyncedQuery(initialQuery);
    if (!isFocused) setValue(initialQuery);
  }

  useEffect(() => () => clearTimeout(debounceRef.current), []);

  function handleChange(next: string) {
    setValue(next);
    if (!live) return;

    clearTimeout(debounceRef.current);
    const query = normalizeQuery(next);
    if (query.length > 0 && query.length < MIN_LIVE_QUERY_LENGTH) return;
    debounceRef.current = setTimeout(() => search(query, { replace: true }), LIVE_SEARCH_DELAY_MS);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    clearTimeout(debounceRef.current);
    search(value, { replace: live });
    // Closes the on-screen keyboard on phones so the results are visible.
    inputRef.current?.blur();
  }

  function handleClear() {
    clearTimeout(debounceRef.current);
    setValue("");
    if (live) search("", { replace: true });
    inputRef.current?.focus();
  }

  const isLarge = size === "large";

  return (
    <form role="search" action="/" onSubmit={handleSubmit} className="relative w-full">
      <label htmlFor={inputId} className="sr-only">
        Søk etter en vare
      </label>
      <span
        className={cn(
          "pointer-events-none absolute top-1/2 -translate-y-1/2 text-subtle",
          isLarge ? "left-5" : "left-3.5",
        )}
      >
        {isPending ? (
          <span
            className={cn(
              "block animate-spin rounded-full border-2 border-current border-t-transparent text-brand",
              isLarge ? "size-5" : "size-4",
            )}
            role="status"
            aria-label="Søker"
          />
        ) : (
          <SearchIcon className={isLarge ? "size-5" : "size-4"} />
        )}
      </span>
      <input
        ref={inputRef}
        id={inputId}
        name="q"
        type="search"
        value={value}
        onChange={(event) => handleChange(event.target.value)}
        onFocus={() => setIsFocused(true)}
        onBlur={() => setIsFocused(false)}
        placeholder={isLarge ? "Søk etter en vare, f.eks. «lettmelk» eller «Norvegia»" : "Søk etter en vare"}
        autoComplete="off"
        autoCorrect="off"
        spellCheck={false}
        enterKeyHint="search"
        autoFocus={autoFocus}
        className={cn(
          "w-full rounded-2xl border border-border bg-surface text-foreground shadow-card outline-none transition",
          "placeholder:text-subtle focus:border-brand focus:ring-4 focus:ring-ring",
          isLarge ? "h-16 pl-13 pr-14 text-lg" : "h-11 pl-10 pr-11 text-base",
        )}
      />
      {value && (
        <button
          type="button"
          onClick={handleClear}
          aria-label="Tøm søkefeltet"
          className={cn(
            "absolute top-1/2 -translate-y-1/2 rounded-full p-1.5 text-subtle transition hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring",
            isLarge ? "right-4" : "right-2",
          )}
        >
          <CloseIcon className="size-4" />
        </button>
      )}
    </form>
  );
}
