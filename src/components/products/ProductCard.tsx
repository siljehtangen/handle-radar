import Link from "next/link";
import { cheaperOutdatedOffers, compareOffers, type Comparison } from "@/lib/products/compare";
import type { ProductWithOffers, Quantity } from "@/lib/products/types";
import { describeUnitPrice, formatUnitPrice } from "@/lib/products/unitPrice";
import { formatMonthYear, formatPrice } from "@/lib/format";
import { cn } from "@/lib/cn";
import { AddToListButton } from "@/components/shopping-list/AddToListButton";
import { ProductImage } from "./ProductImage";
import { StoreLogo } from "./StoreLogo";
import { UpdatedLabel } from "./UpdatedLabel";

function storeCount(count: number) {
  return count === 1 ? "1 butikk" : `${count} butikker`;
}

export function ProductCard({
  item,
  now,
  showOutdated,
}: {
  item: ProductWithOffers;
  now: Date;
  showOutdated: boolean;
}) {
  const { product, offers } = item;
  const comparison = compareOffers(offers, now);
  const meta = [product.brand, product.size].filter(Boolean).join(" · ");

  return (
    // The title link stretches over the whole card (its ::after covers it), so
    // the card is clickable while the add button stays a separate control.
    <article className="group relative flex w-full flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-card transition hover:-translate-y-0.5 hover:border-brand/40 has-[a:focus-visible]:ring-4 has-[a:focus-visible]:ring-ring">
      <ProductImage src={product.image} alt="" className="aspect-[4/3] p-5" />
      <div className="absolute right-3 top-3 z-10">
        <AddToListButton
          variant="compact"
          product={{ ean: product.ean, name: product.name, image: product.image, size: product.size }}
        />
      </div>

      <div className="flex flex-1 flex-col gap-1 border-t border-border p-4">
        {meta && <p className="truncate text-xs font-medium uppercase tracking-wide text-subtle">{meta}</p>}
        <h3 className="line-clamp-2 font-medium leading-snug">
          <Link
            href={`/produkt/${product.ean}`}
            className="after:absolute after:inset-0 after:content-[''] group-hover:text-brand focus-visible:outline-none"
          >
            {product.name}
          </Link>
        </h3>

        <div className="mt-auto pt-4">
          <PriceSummary
            comparison={comparison}
            quantity={product.quantity}
            now={now}
            showOutdated={showOutdated}
          />
        </div>
      </div>
    </article>
  );
}

function PriceSummary({
  comparison,
  quantity,
  now,
  showOutdated,
}: {
  comparison: Comparison;
  quantity: Quantity | null;
  now: Date;
  showOutdated: boolean;
}) {
  const [best] = comparison.cheapest;

  if (!best) {
    return <p className="rounded-xl bg-surface-muted p-3 text-sm text-muted">Ingen priser registrert</p>;
  }

  if (comparison.basis === "outdated" && !showOutdated) {
    return (
      <div className="rounded-xl bg-surface-muted p-3 text-sm">
        <p className="font-medium text-muted">Ingen oppdaterte priser</p>
        <p className="mt-0.5 text-xs text-subtle">Slå på «Vis eldre priser» for å se dem</p>
      </div>
    );
  }

  const isCurrent = comparison.basis === "current";
  const shownStores = showOutdated
    ? comparison.current.length + comparison.outdated.length
    : comparison.current.length;
  const [cheaperOld] = showOutdated ? cheaperOutdatedOffers(comparison) : [];

  return (
    <div className={cn("rounded-xl p-3", isCurrent ? "bg-deal-soft" : "bg-surface-muted")}>
      <div className="flex items-baseline justify-between gap-2">
        <p
          className={cn(
            "text-[11px] font-semibold uppercase tracking-wider",
            isCurrent ? "text-deal" : "text-muted",
          )}
        >
          {isCurrent ? "Billigst" : "Kun eldre priser"}
        </p>
        <span className="shrink-0 text-xs text-muted">av {storeCount(shownStores)}</span>
      </div>
      <div className="mt-1.5 flex items-center gap-2.5">
        <StoreLogo store={best.store} size="sm" />
        <span className="min-w-0 flex-1 truncate text-sm font-medium">
          {best.store.name}
          {comparison.cheapest.length > 1 && <span className="text-muted"> +{comparison.cheapest.length - 1}</span>}
        </span>
        <span className="flex flex-col items-end">
          <span className="text-lg font-semibold leading-tight tabular-nums">{formatPrice(best.price)}</span>
          {quantity && <UnitPrice price={best.price} quantity={quantity} />}
        </span>
      </div>
      <UpdatedLabel checkedAt={best.checkedAt} freshness={best.freshness} now={now} className="mt-2" />
      {cheaperOld && (
        <p className="mt-2 border-t border-border/60 pt-2 text-xs text-muted">
          {cheaperOld.store.name} hadde {formatPrice(cheaperOld.price)} i {formatMonthYear(cheaperOld.checkedAt)}
        </p>
      )}
    </div>
  );
}

function UnitPrice({ price, quantity }: { price: number; quantity: Quantity }) {
  return (
    <span className="text-xs tabular-nums text-muted">
      <span aria-hidden="true">{formatUnitPrice(price, quantity)}</span>
      <span className="sr-only">{describeUnitPrice(price, quantity)}</span>
    </span>
  );
}
