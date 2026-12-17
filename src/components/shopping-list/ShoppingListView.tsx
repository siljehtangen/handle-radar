"use client";

import Link from "next/link";
import { useState } from "react";
import { ApiErrorMessage } from "@/components/products/ApiErrorMessage";
import { ProductImage } from "@/components/products/ProductImage";
import { StoreLogo } from "@/components/products/StoreLogo";
import { UpdatedLabel } from "@/components/products/UpdatedLabel";
import { ListIcon, SearchIcon } from "@/components/ui/icons";
import { StateMessage } from "@/components/ui/StateMessage";
import { cn } from "@/lib/cn";
import { formatPrice } from "@/lib/format";
import { getFreshness } from "@/lib/products/compare";
import type { Offer } from "@/lib/products/types";
import { compareBasket } from "@/lib/shopping-list/basket";
import type { ListItem } from "@/lib/shopping-list/types";
import { useBasketPrices } from "@/lib/shopping-list/useBasketPrices";
import { shoppingList, useShoppingList } from "@/lib/shopping-list/useShoppingList";
import { BasketSummary } from "./BasketSummary";
import { QuantityStepper } from "./QuantityStepper";

export function ShoppingListView() {
  const items = useShoppingList();
  const { response, isLoading, retry } = useBasketPrices(items?.map((item) => item.ean) ?? []);

  if (items === null) return <ListSkeleton />;
  if (items.length === 0) return <EmptyList />;

  const prices = response?.ok ? response.prices : null;
  // Prices are stamped with the server's clock, so "updated …" labels stay consistent.
  const now = response?.ok ? new Date(response.generatedAt) : null;
  // Only items whose prices have arrived take part; newly added ones join when loaded.
  const known = prices ? items.filter((item) => item.ean in prices) : [];
  const comparison = prices ? compareBasket(known, prices) : null;
  const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="pt-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Handleliste</h1>
          <p className="mt-1 text-muted">
            {items.length} {items.length === 1 ? "vare" : "varer"} · {totalQuantity} stk
          </p>
        </div>
        <ClearListButton />
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-10">
        <section aria-label="Varer på listen">
          <ul className="space-y-2">
            {items.map((item) => (
              <ItemRow
                key={item.ean}
                item={item}
                cheapest={comparison?.cheapestByEan[item.ean] ?? null}
                isPriceLoading={!prices || !(item.ean in prices)}
                now={now}
              />
            ))}
          </ul>
          <Link
            href="/"
            className="mt-4 inline-flex items-center gap-2 rounded-xl px-2 py-1.5 text-sm font-medium text-brand hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring"
          >
            <SearchIcon className="size-4" />
            Finn flere varer
          </Link>
        </section>

        {/* On phones the answer comes first, above the items. */}
        <aside
          aria-busy={isLoading}
          className={cn(
            "order-first transition-opacity lg:order-none lg:sticky lg:top-24 lg:self-start",
            isLoading && comparison && "opacity-60",
          )}
        >
          {response && !response.ok && !isLoading ? (
            <ApiErrorMessage error={response.error} onRetry={retry} />
          ) : comparison ? (
            <BasketSummary comparison={comparison} itemCount={known.length} />
          ) : (
            <SummarySkeleton />
          )}
        </aside>
      </div>
    </div>
  );
}

function ItemRow({
  item,
  cheapest,
  isPriceLoading,
  now,
}: {
  item: ListItem;
  cheapest: Offer | null;
  isPriceLoading: boolean;
  now: Date | null;
}) {
  return (
    <li className="rounded-2xl border border-border bg-surface p-3">
      <div className="flex items-center gap-3">
        <ProductImage src={item.image} alt="" className="size-16 shrink-0 rounded-xl border border-border p-1.5" />
        <div className="min-w-0 flex-1">
          <Link
            href={`/produkt/${item.ean}`}
            className="line-clamp-2 rounded font-medium leading-snug hover:text-brand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring"
          >
            {item.name}
          </Link>
          {item.size && <p className="text-xs text-subtle">{item.size}</p>}
        </div>
        <QuantityStepper
          quantity={item.quantity}
          productName={item.name}
          onChange={(quantity) => shoppingList.setQuantity(item.ean, quantity)}
          size="sm"
        />
      </div>
      {/* Lined up under the name: 64px image + 12px gap. */}
      <div className="mt-2 pl-[76px] text-xs">
        {isPriceLoading ? (
          <span className="inline-block h-4 w-40 animate-pulse rounded bg-surface-muted" aria-label="Henter pris" />
        ) : cheapest && now ? (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5 text-muted">
              Billigst hos
              <StoreLogo store={cheapest.store} size="xs" />
              <span className="font-medium text-foreground">{cheapest.store.name}</span>
              <span className="font-semibold tabular-nums text-deal">{formatPrice(cheapest.price)}</span>
            </span>
            <UpdatedLabel checkedAt={cheapest.checkedAt} freshness={getFreshness(cheapest.checkedAt, now)} now={now} />
          </div>
        ) : (
          <span>
            <span className="text-warn">Ingen oppdatert pris</span>
            <span className="text-subtle"> · </span>
            <Link
              href={`/produkt/${item.ean}`}
              className="rounded font-medium text-brand hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring"
            >
              Se eldre priser
            </Link>
          </span>
        )}
      </div>
    </li>
  );
}

function ClearListButton() {
  const [isConfirming, setIsConfirming] = useState(false);
  const buttonClass =
    "rounded-xl px-3 py-2 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring";

  if (!isConfirming) {
    return (
      <button
        type="button"
        onClick={() => setIsConfirming(true)}
        className={cn(buttonClass, "text-muted hover:bg-surface-muted hover:text-foreground")}
      >
        Tøm listen
      </button>
    );
  }

  return (
    <div className="flex items-center gap-2" role="group" aria-label="Bekreft tømming">
      <span className="text-sm text-muted">Fjerne alle varene?</span>
      <button
        type="button"
        onClick={() => shoppingList.clear()}
        className={cn(buttonClass, "bg-danger-soft text-danger hover:brightness-95")}
      >
        Ja, tøm
      </button>
      <button
        type="button"
        onClick={() => setIsConfirming(false)}
        autoFocus
        className={cn(buttonClass, "text-muted hover:bg-surface-muted hover:text-foreground")}
      >
        Avbryt
      </button>
    </div>
  );
}

function EmptyList() {
  return (
    <StateMessage
      icon={<ListIcon className="size-6" />}
      title="Handlelisten er tom"
      action={
        <Link
          href="/"
          className="rounded-xl bg-brand px-5 py-2.5 font-medium text-on-brand transition hover:bg-brand-strong focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring"
        >
          Søk etter varer
        </Link>
      }
    >
      <p>
        Trykk <strong className="font-semibold text-foreground">+</strong> på en vare for å legge den til. Så viser vi
        hvilken butikk som er billigst for hele handlelisten.
      </p>
    </StateMessage>
  );
}

function Block({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-2xl bg-surface-muted", className)} />;
}

function SummarySkeleton() {
  return (
    <div className="space-y-4" aria-hidden="true">
      <Block className="h-64 rounded-3xl" />
      <Block className="h-48 rounded-3xl" />
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="pt-8" aria-hidden="true">
      <Block className="h-9 w-48 rounded-lg" />
      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]">
        <div className="space-y-2">
          {Array.from({ length: 4 }, (_, i) => (
            <Block key={i} className="h-24" />
          ))}
        </div>
        <SummarySkeleton />
      </div>
    </div>
  );
}
