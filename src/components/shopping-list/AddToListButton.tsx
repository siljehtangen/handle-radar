"use client";

import Link from "next/link";
import { ArrowRightIcon, PlusIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { MAX_LIST_ITEMS } from "@/lib/shopping-list/list";
import type { ListProduct } from "@/lib/shopping-list/types";
import { shoppingList, useShoppingList } from "@/lib/shopping-list/useShoppingList";
import { QuantityStepper } from "./QuantityStepper";

/**
 * Adds a product to the shopping list, then turns into a quantity stepper.
 * `compact` is the round button that sits on a product card.
 */
export function AddToListButton({
  product,
  variant = "full",
}: {
  product: ListProduct;
  variant?: "compact" | "full";
}) {
  const items = useShoppingList();
  const item = items?.find((entry) => entry.ean === product.ean);
  const isFull = (items?.length ?? 0) >= MAX_LIST_ITEMS;
  const isCompact = variant === "compact";

  if (item) {
    const stepper = (
      <QuantityStepper
        quantity={item.quantity}
        productName={product.name}
        onChange={(quantity) => shoppingList.setQuantity(product.ean, quantity)}
        size={isCompact ? "sm" : "md"}
      />
    );
    if (isCompact) return stepper;

    return (
      <div className="flex flex-wrap items-center gap-3">
        {stepper}
        <Link
          href="/handleliste"
          className="inline-flex items-center gap-1.5 rounded-lg text-sm font-medium text-brand hover:underline focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring"
        >
          Se handlelisten
          <ArrowRightIcon className="size-4" />
        </Link>
      </div>
    );
  }

  return (
    <button
      type="button"
      onClick={() => shoppingList.add(product)}
      disabled={isFull}
      title={isFull ? `Handlelisten kan ha opptil ${MAX_LIST_ITEMS} varer` : undefined}
      aria-label={isCompact ? `Legg ${product.name} i handlelisten` : undefined}
      className={cn(
        "inline-flex items-center justify-center gap-2 font-medium transition focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        isCompact
          ? "size-9 rounded-full border border-border bg-surface text-brand shadow-card hover:border-brand hover:bg-brand hover:text-on-brand"
          : "rounded-xl bg-brand px-5 py-3 text-on-brand hover:bg-brand-strong",
      )}
    >
      <PlusIcon className={isCompact ? "size-4.5" : "size-5"} />
      {!isCompact && "Legg i handlelisten"}
    </button>
  );
}
