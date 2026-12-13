"use client";

import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { useSearch } from "./SearchProvider";

/** Dims the current results while a new search is loading. */
export function PendingResults({ children }: { children: ReactNode }) {
  const { isPending } = useSearch();
  return (
    <div
      aria-busy={isPending}
      className={cn("transition-opacity duration-200", isPending && "pointer-events-none opacity-50")}
    >
      {children}
    </div>
  );
}
