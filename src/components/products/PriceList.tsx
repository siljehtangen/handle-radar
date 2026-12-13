import { OUTDATED_AFTER_DAYS, visibleOffers, type Comparison, type RankedOffer } from "@/lib/products/compare";
import { formatList, formatPrice } from "@/lib/format";
import { cn } from "@/lib/cn";
import { ExternalIcon } from "@/components/ui/icons";
import { OutdatedToggle } from "./OutdatedToggle";
import { StoreLogo } from "./StoreLogo";
import { UpdatedLabel } from "./UpdatedLabel";

function PriceTag({ offer, hasCurrentPrices }: { offer: RankedOffer; hasCurrentPrices: boolean }) {
  if (offer.isCheapest) {
    return <span className="rounded-full bg-deal-soft px-2 py-0.5 text-xs font-semibold text-deal">Billigst</span>;
  }
  // Next to current prices, an old price's difference would be misleading.
  if (offer.freshness === "outdated" && hasCurrentPrices) {
    return <span className="rounded-full bg-warn-soft px-2 py-0.5 text-xs font-semibold text-warn">Gammel pris</span>;
  }
  if (offer.overCheapest === 0) return <span className="text-xs text-muted">Samme pris</span>;
  return <span className="text-xs tabular-nums text-muted">+{formatPrice(offer.overCheapest)}</span>;
}

function OfferRow({
  offer,
  maxPrice,
  now,
  hasCurrentPrices,
}: {
  offer: RankedOffer;
  maxPrice: number;
  now: Date;
  hasCurrentPrices: boolean;
}) {
  const isOutdated = offer.freshness === "outdated";

  return (
    <li
      className={cn(
        "relative flex items-center gap-3 rounded-2xl border p-3 sm:gap-4 sm:p-4",
        offer.isCheapest && "border-brand/30 bg-deal-soft/50",
        !offer.isCheapest && !isOutdated && "border-border bg-surface",
        !offer.isCheapest && isOutdated && "border-dashed border-border bg-surface/60",
      )}
    >
      <StoreLogo store={offer.store} />
      <div className="min-w-0 flex-1">
        {offer.url ? (
          <a
            href={offer.url}
            target="_blank"
            rel="noreferrer"
            className="group inline-flex max-w-full items-center gap-1.5 rounded font-medium hover:text-brand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring"
          >
            <span className="truncate">{offer.store.name}</span>
            <ExternalIcon className="size-3.5 shrink-0 text-subtle group-hover:text-brand" />
            <span className="sr-only">(åpner nettbutikken)</span>
          </a>
        ) : (
          <span className="font-medium">{offer.store.name}</span>
        )}
        <div className="mt-0.5">
          <UpdatedLabel checkedAt={offer.checkedAt} freshness={offer.freshness} now={now} />
        </div>
        {/* Relative price bar for at-a-glance comparison. */}
        <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-muted" aria-hidden="true">
          <div
            className={cn(
              "h-full rounded-full",
              offer.isCheapest ? "bg-deal" : isOutdated ? "bg-warn/40" : "bg-subtle/50",
            )}
            style={{ width: `${maxPrice > 0 ? Math.max(4, (offer.price / maxPrice) * 100) : 0}%` }}
          />
        </div>
      </div>
      <div className="flex flex-col items-end gap-1 text-right">
        <span className={cn("text-lg font-semibold tabular-nums", isOutdated && "text-muted")}>
          {formatPrice(offer.price)}
        </span>
        <PriceTag offer={offer} hasCurrentPrices={hasCurrentPrices} />
      </div>
    </li>
  );
}

export function PriceList({
  comparison,
  now,
  showOutdated,
}: {
  comparison: Comparison;
  now: Date;
  showOutdated: boolean;
}) {
  const offers = visibleOffers(comparison, showOutdated);
  const maxPrice = Math.max(0, ...offers.map((o) => o.price));
  const hasCurrentPrices = comparison.current.length > 0;
  const outdatedStores = comparison.outdated.map((o) => o.store.name);

  return (
    <section aria-labelledby="all-prices-heading" className="mt-8">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2 id="all-prices-heading" className="text-lg font-semibold">
          Pris i alle butikker
        </h2>
        {outdatedStores.length > 0 && (
          <OutdatedToggle
            enabled={showOutdated}
            label={`Vis eldre priser (${outdatedStores.length})`}
            description={`${formatList(outdatedStores)} – ikke oppdatert på over ${OUTDATED_AFTER_DAYS} dager`}
          />
        )}
      </div>

      {offers.length > 0 ? (
        <ol className="space-y-2">
          {offers.map((offer) => (
            <OfferRow
              key={offer.store.code}
              offer={offer}
              maxPrice={maxPrice}
              now={now}
              hasCurrentPrices={hasCurrentPrices}
            />
          ))}
        </ol>
      ) : (
        <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted">
          Ingen butikker har oppdatert prisen på denne varen de siste {OUTDATED_AFTER_DAYS} dagene. Slå på
          «Vis eldre priser» for å se de siste prisene vi har.
        </p>
      )}
    </section>
  );
}
