import type { Freshness } from "@/lib/products/compare";
import { formatFullDate, formatMonthYear, formatUpdated } from "@/lib/format";
import { cn } from "@/lib/cn";

const DOT: Record<Freshness, string> = {
  fresh: "bg-deal",
  aging: "bg-warn",
  outdated: "bg-subtle",
};

const DESCRIPTION: Record<Freshness, string> = {
  fresh: "Nylig oppdatert pris",
  aging: "Prisen er noen dager gammel",
  outdated: "Utdatert pris",
};

/**
 * "● Oppdatert i dag kl. 09:10", coloured by how fresh the price is. Outdated
 * prices show their month instead ("Pris fra april 2023"), which says more
 * than "for 3 år siden".
 */
export function UpdatedLabel({
  checkedAt,
  freshness,
  now,
  className,
}: {
  checkedAt: string;
  freshness: Freshness;
  now: Date;
  className?: string;
}) {
  const text =
    freshness === "outdated"
      ? `Pris fra ${formatMonthYear(checkedAt)}`
      : `Oppdatert ${formatUpdated(checkedAt, now)}`;

  return (
    <span
      className={cn("inline-flex items-center gap-1.5 text-xs text-muted", className)}
      title={`${DESCRIPTION[freshness]} – sist sjekket ${formatFullDate(checkedAt)}`}
    >
      <span className={cn("size-1.5 shrink-0 rounded-full", DOT[freshness])} aria-hidden="true" />
      <time dateTime={checkedAt}>{text}</time>
    </span>
  );
}
