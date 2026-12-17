import { StoreLogo } from "@/components/products/StoreLogo";
import { AlertIcon, TagIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { formatList, formatPrice } from "@/lib/format";
import { OUTDATED_AFTER_DAYS } from "@/lib/products/compare";
import type { BasketComparison, StoreTotal } from "@/lib/shopping-list/basket";

const itemWord = (count: number) => (count === 1 ? "vare" : "varer");

/** The answer to "which store is cheapest for my whole list?" */
export function BasketSummary({
  comparison,
  itemCount,
}: {
  comparison: BasketComparison;
  /** Number of different products on the list. */
  itemCount: number;
}) {
  const { cheapestStore, stores, split, unpriced } = comparison;
  const pricedCount = itemCount - unpriced.length;
  const priciestComplete = stores.filter((store) => store.isComplete).at(-1);
  const bestPartial = stores[0];

  return (
    <div className="space-y-4">
      {cheapestStore ? (
        <section
          aria-labelledby="basket-cheapest-heading"
          className="relative overflow-hidden rounded-3xl border border-brand/25 bg-surface p-6 shadow-card"
        >
          <div className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-brand-soft blur-2xl" aria-hidden="true" />
          <div className="relative">
            <p
              id="basket-cheapest-heading"
              className="inline-flex items-center gap-1.5 rounded-full bg-deal-soft px-3 py-1 text-xs font-semibold uppercase tracking-wider text-deal"
            >
              <TagIcon className="size-3.5" />
              Billigst for hele listen
            </p>
            <div className="mt-5 flex items-center gap-4">
              <StoreLogo store={cheapestStore.store} size="lg" />
              <div className="min-w-0 flex-1">
                <p className="truncate text-2xl font-semibold tracking-tight">{cheapestStore.store.name}</p>
                <p className="text-sm text-muted">
                  {unpriced.length === 0
                    ? `Har alle ${pricedCount} ${itemWord(pricedCount)}`
                    : `Har alle ${pricedCount} ${itemWord(pricedCount)} som har pris`}
                </p>
              </div>
            </div>
            <p className="mt-4 text-5xl font-bold tracking-tight tabular-nums text-deal">
              {formatPrice(cheapestStore.total)}
            </p>
            {comparison.maxSaving > 0 && priciestComplete && (
              <p className="mt-4 border-t border-border pt-4 text-sm text-muted">
                Du sparer{" "}
                <strong className="font-semibold text-foreground">{formatPrice(comparison.maxSaving)}</strong>{" "}
                sammenlignet med {priciestComplete.store.name}.
              </p>
            )}
          </div>
        </section>
      ) : (
        bestPartial && (
          <section className="rounded-3xl border border-border bg-surface p-6 shadow-card">
            <p className="flex items-center gap-2 font-semibold">
              <AlertIcon className="size-5 text-warn" />
              Ingen butikk har alle varene
            </p>
            <p className="mt-2 text-sm text-muted">
              {bestPartial.store.name} har flest: {pricedCount - bestPartial.missing.length} av {pricedCount}{" "}
              {itemWord(pricedCount)}. Se totalene under, eller handle hver vare der den er billigst.
            </p>
          </section>
        )
      )}

      {split.storeCount > 1 && (split.saving > 0 || !cheapestStore) && (
        <section className="rounded-2xl border border-dashed border-brand/40 bg-brand-soft/40 p-4 text-sm">
          <p className="font-semibold">Vil du handle i flere butikker?</p>
          <p className="mt-1 text-muted">
            Kjøper du hver vare der den er billigst, koster alt{" "}
            <strong className="font-semibold text-foreground">{formatPrice(split.total)}</strong>
            {split.saving > 0 && (
              <>
                {" "}
                – <strong className="font-semibold text-deal">{formatPrice(split.saving)} mindre</strong>
              </>
            )}
            , fordelt på {split.storeCount} butikker:{" "}
            {formatList([...new Set(split.picks.map((pick) => pick.offer.store.name))])}.
          </p>
        </section>
      )}

      {stores.length > 0 && (
        <section aria-labelledby="store-totals-heading" className="rounded-3xl border border-border bg-surface p-4 shadow-card">
          <h2 id="store-totals-heading" className="px-2 pb-2 pt-1 font-semibold">
            Totalpris per butikk
          </h2>
          <ol className="divide-y divide-border">
            {stores.map((store) => (
              <StoreTotalRow
                key={store.store.code}
                total={store}
                pricedCount={pricedCount}
                isCheapest={store.store.code === cheapestStore?.store.code}
              />
            ))}
          </ol>
        </section>
      )}

      <p className="px-2 text-xs text-muted">
        {unpriced.length > 0 &&
          `${unpriced.length} ${itemWord(unpriced.length)} har ingen oppdatert pris og er ikke regnet med. `}
        Bare priser oppdatert de siste {OUTDATED_AFTER_DAYS} dagene er med. Nettpriser kan avvike fra prisen i butikk.
      </p>
    </div>
  );
}

function StoreTotalRow({
  total,
  pricedCount,
  isCheapest,
}: {
  total: StoreTotal;
  pricedCount: number;
  isCheapest: boolean;
}) {
  const has = pricedCount - total.missing.length;

  return (
    <li className={cn("flex items-center gap-3 px-2 py-3", !total.isComplete && "opacity-70")}>
      <StoreLogo store={total.store} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{total.store.name}</p>
        <p className={cn("text-xs", total.isComplete ? "text-muted" : "text-warn")}>
          {total.isComplete
            ? "Har alle varene"
            : `Mangler ${total.missing.length} ${itemWord(total.missing.length)}`}
        </p>
      </div>
      <div className="text-right">
        <p className={cn("font-semibold tabular-nums", isCheapest && "text-deal")}>{formatPrice(total.total)}</p>
        {!total.isComplete && (
          <p className="text-xs text-muted">
            for {has} av {pricedCount}
          </p>
        )}
      </div>
    </li>
  );
}
