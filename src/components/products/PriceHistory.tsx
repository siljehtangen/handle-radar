"use client";

import { useState } from "react";
import { cn } from "@/lib/cn";
import { formatList, formatPrice } from "@/lib/format";
import { storesWithChanges, type HistorySeries, type PriceHistory as History } from "@/lib/products/history";
import { ArrowDownIcon, ArrowUpIcon } from "@/components/ui/icons";
import { LineKey, PriceHistoryChart } from "./PriceHistoryChart";
import { StoreLogo } from "./StoreLogo";

interface Props {
  history: History;
  /** Store highlighted at first, normally today's cheapest. */
  initialStore: string;
  /** Whether some stores were left out because their prices are old. */
  hasOutdatedStores: boolean;
}

function summary(history: History): string {
  const period = `de siste ${history.days.length} dagene`;
  const changed = storesWithChanges(history);
  if (changed.length === 0) return `Ingen butikker har endret prisen ${period}.`;
  if (changed.length === history.series.length && changed.length > 1) {
    return `Alle butikkene har endret prisen ${period}.`;
  }
  return `${formatList(changed.map((s) => s.store.name))} har endret prisen ${period}.`;
}

export function PriceHistory({ history, initialStore, hasOutdatedStores }: Props) {
  const [highlighted, setHighlighted] = useState(initialStore);

  return (
    <section aria-labelledby="price-history-heading" className="mt-10">
      <h2 id="price-history-heading" className="text-xl font-semibold tracking-tight">
        Prisutvikling
      </h2>
      <p className="mt-1 text-sm text-muted">{summary(history)}</p>

      <div className="mt-4 rounded-3xl border border-border bg-surface p-3 shadow-card sm:p-5">
        <PriceHistoryChart history={history} highlighted={highlighted} />

        <table className="mt-4 w-full text-sm">
          <caption className="sr-only">
            Pris per butikk de siste {history.days.length} dagene. Velg en butikk for å fremheve den i grafen.
          </caption>
          <thead>
            <tr className="border-b border-border text-left text-xs text-muted">
              <th scope="col" className="py-2 pr-2 font-medium">
                Butikk
              </th>
              <th scope="col" className="px-2 py-2 text-right font-medium">
                Nå
              </th>
              <th scope="col" className="hidden px-2 py-2 text-right font-medium sm:table-cell">
                Lavest
              </th>
              <th scope="col" className="hidden px-2 py-2 text-right font-medium sm:table-cell">
                Høyest
              </th>
              <th scope="col" className="py-2 pl-2 text-right font-medium">
                Endring
              </th>
            </tr>
          </thead>
          <tbody>
            {history.series.map((series) => (
              <StoreRow
                key={series.store.code}
                series={series}
                isHighlighted={series.store.code === highlighted}
                onSelect={() => setHighlighted(series.store.code)}
              />
            ))}
          </tbody>
        </table>
      </div>

      {hasOutdatedStores && (
        <p className="mt-3 text-xs text-subtle">
          Butikker uten pris de siste 30 dagene er ikke med i grafen.
        </p>
      )}
    </section>
  );
}

function StoreRow({
  series,
  isHighlighted,
  onSelect,
}: {
  series: HistorySeries;
  isHighlighted: boolean;
  onSelect: () => void;
}) {
  return (
    <tr className={cn("border-b border-border last:border-0", isHighlighted && "bg-brand-soft/60")}>
      <th scope="row" className="py-1.5 pr-2 text-left font-normal">
        <button
          type="button"
          aria-pressed={isHighlighted}
          onClick={onSelect}
          className={cn(
            "flex w-full items-center gap-2.5 rounded-lg px-1.5 py-1 text-left hover:text-brand",
            "focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring",
            isHighlighted && "font-semibold",
          )}
        >
          <LineKey highlighted={isHighlighted} />
          <StoreLogo store={series.store} size="xs" />
          <span className="truncate">{series.store.name}</span>
        </button>
      </th>
      <td className="px-2 py-1.5 text-right font-semibold tabular-nums">{formatPrice(series.current)}</td>
      <td className="hidden px-2 py-1.5 text-right tabular-nums text-muted sm:table-cell">
        {formatPrice(series.lowest)}
      </td>
      <td className="hidden px-2 py-1.5 text-right tabular-nums text-muted sm:table-cell">
        {formatPrice(series.highest)}
      </td>
      <td className="py-1.5 pl-2 text-right">
        <Change change={series.change} />
      </td>
    </tr>
  );
}

function Change({ change }: { change: number }) {
  if (change === 0) return <span className="text-muted">Uendret</span>;

  const isDown = change < 0;
  const Icon = isDown ? ArrowDownIcon : ArrowUpIcon;
  return (
    <span
      className={cn(
        "inline-flex items-center justify-end gap-1 font-medium tabular-nums",
        isDown ? "text-deal" : "text-danger",
      )}
    >
      <Icon className="size-3.5" />
      <span className="sr-only">{isDown ? "Ned" : "Opp"}</span>
      {isDown ? "−" : "+"}
      {formatPrice(Math.abs(change))}
    </span>
  );
}
