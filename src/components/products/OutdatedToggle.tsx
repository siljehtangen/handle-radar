"use client";

import { useOptimistic, useTransition } from "react";
import { setShowOutdated } from "@/app/actions";
import { cn } from "@/lib/cn";

/**
 * Switch for including prices that haven't been updated in a long time. The
 * choice is saved in a cookie, so it follows the user between pages.
 */
export function OutdatedToggle({
  enabled,
  label = "Vis eldre priser",
  description,
  className,
}: {
  enabled: boolean;
  label?: string;
  description?: string;
  className?: string;
}) {
  const [isPending, startTransition] = useTransition();
  const [optimisticEnabled, setOptimisticEnabled] = useOptimistic(enabled);

  function toggle() {
    const next = !optimisticEnabled;
    startTransition(async () => {
      setOptimisticEnabled(next);
      await setShowOutdated(next);
    });
  }

  return (
    <button
      type="button"
      role="switch"
      aria-checked={optimisticEnabled}
      aria-busy={isPending}
      onClick={toggle}
      className={cn(
        "group inline-flex items-center gap-3 rounded-xl text-left focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring",
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors",
          optimisticEnabled ? "border-warn bg-warn" : "border-border bg-surface-muted group-hover:border-subtle",
        )}
      >
        <span
          className={cn(
            "inline-block size-4.5 rounded-full bg-white shadow-sm transition-transform",
            optimisticEnabled ? "translate-x-5.5" : "translate-x-0.5",
          )}
        />
      </span>
      <span className="flex flex-col">
        <span className="text-sm font-medium">{label}</span>
        {description && <span className="text-xs text-muted">{description}</span>}
      </span>
    </button>
  );
}
