import { cheaperOutdatedOffers, OUTDATED_AFTER_DAYS, type Comparison } from "@/lib/products/compare";
import { formatList, formatMonthYear, formatPrice } from "@/lib/format";
import type { Quantity } from "@/lib/products/types";
import { describeUnitPrice } from "@/lib/products/unitPrice";
import { AlertIcon, ExternalIcon, TagIcon } from "@/components/ui/icons";
import { StoreLogo } from "./StoreLogo";
import { UpdatedLabel } from "./UpdatedLabel";

/** The answer to "where is it cheapest?", shown first and big. */
export function CheapestCard({
  comparison,
  quantity,
  now,
  showOutdated,
}: {
  comparison: Comparison;
  /** Package contents, for the price per kg/l. */
  quantity: Quantity | null;
  now: Date;
  showOutdated: boolean;
}) {
  const [best, ...tiedWith] = comparison.cheapest;
  if (!best) return null;
  const cheaperOld = showOutdated ? cheaperOutdatedOffers(comparison) : [];

  const isCurrent = comparison.basis === "current";
  // The stores the cheapest price was chosen from (current ones, unless none exist).
  const compared = isCurrent ? comparison.current : comparison.outdated;
  const mostExpensive = compared.at(-1);

  return (
    <section
      aria-labelledby="cheapest-heading"
      className="relative overflow-hidden rounded-3xl border border-brand/25 bg-surface p-6 shadow-card sm:p-8"
    >
      <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-brand-soft blur-2xl" aria-hidden="true" />

      <div className="relative">
        <p
          id="cheapest-heading"
          className="inline-flex items-center gap-1.5 rounded-full bg-deal-soft px-3 py-1 text-xs font-semibold uppercase tracking-wider text-deal"
        >
          <TagIcon className="size-3.5" />
          {isCurrent ? "Billigst akkurat nå" : "Billigst sist vi sjekket"}
        </p>

        <div className="mt-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
          <div className="flex items-center gap-4">
            <StoreLogo store={best.store} size="lg" />
            <div>
              <p className="text-2xl font-semibold tracking-tight">{best.store.name}</p>
              <UpdatedLabel checkedAt={best.checkedAt} freshness={best.freshness} now={now} className="mt-1 text-sm" />
            </div>
          </div>
          <div className="text-right">
            <p className="text-5xl font-bold tracking-tight tabular-nums text-deal">{formatPrice(best.price)}</p>
            {quantity && (
              <p className="mt-1 text-sm tabular-nums text-muted">{describeUnitPrice(best.price, quantity)}</p>
            )}
          </div>
        </div>

        {tiedWith.length > 0 && (
          <p className="mt-4 text-sm text-muted">
            Samme pris hos {formatList(tiedWith.map((offer) => offer.store.name))}.
          </p>
        )}

        {cheaperOld.length > 0 && (
          <ul className="mt-4 space-y-1 rounded-xl bg-warn-soft p-3 text-sm text-warn">
            {cheaperOld.map((offer) => (
              <li key={offer.store.code}>
                {offer.store.name} hadde{" "}
                <strong className="font-semibold tabular-nums">{formatPrice(offer.price)}</strong> i{" "}
                {formatMonthYear(offer.checkedAt)}, men prisen er ikke oppdatert siden og kan ha endret seg.
              </li>
            ))}
          </ul>
        )}

        {!isCurrent && (
          <p className="mt-5 flex gap-2 rounded-xl bg-warn-soft p-3 text-sm text-warn">
            <AlertIcon className="mt-0.5 size-4 shrink-0" />
            Ingen butikk har oppdatert prisen de siste {OUTDATED_AFTER_DAYS} dagene, så den kan ha endret seg.
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-border pt-5">
          <p className="text-sm text-muted">
            {comparison.maxSaving > 0 && mostExpensive ? (
              <>
                Du sparer opptil{" "}
                <strong className="font-semibold text-foreground">{formatPrice(comparison.maxSaving)}</strong>{" "}
                sammenlignet med {mostExpensive.store.name}.
              </>
            ) : compared.length > 1 ? (
              "Samme pris i alle butikkene med oppdatert pris."
            ) : (
              "Vi har bare pris fra én butikk for denne varen."
            )}
          </p>
          {best.url && (
            <a
              href={best.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2.5 text-sm font-medium text-on-brand transition hover:bg-brand-strong focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring"
            >
              Se varen hos {best.store.name}
              <ExternalIcon className="size-4" />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}
