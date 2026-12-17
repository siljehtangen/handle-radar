"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";

/** "Try again": re-renders the page from the server, or runs `onRetry` if given. */
export function RetryButton({ onRetry }: { onRetry?: () => void }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      onClick={() => (onRetry ? onRetry() : startTransition(() => router.refresh()))}
      disabled={isPending}
      className="rounded-xl bg-brand px-5 py-2.5 font-medium text-on-brand transition hover:bg-brand-strong focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring disabled:opacity-60"
    >
      {isPending ? "Prøver igjen …" : "Prøv igjen"}
    </button>
  );
}
