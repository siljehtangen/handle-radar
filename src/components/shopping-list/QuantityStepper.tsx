"use client";

import { MinusIcon, PlusIcon, TrashIcon } from "@/components/ui/icons";
import { cn } from "@/lib/cn";
import { MAX_QUANTITY } from "@/lib/shopping-list/list";

const BUTTON =
  "flex items-center justify-center rounded-full text-muted transition hover:bg-surface-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring disabled:opacity-40 disabled:hover:bg-transparent";

/** − 2 + control. Going below one removes the item, so the minus turns into a bin. */
export function QuantityStepper({
  quantity,
  productName,
  onChange,
  size = "md",
}: {
  quantity: number;
  productName: string;
  onChange: (quantity: number) => void;
  size?: "sm" | "md";
}) {
  const isSmall = size === "sm";
  const buttonSize = isSmall ? "size-8" : "size-10";
  const iconSize = isSmall ? "size-3.5" : "size-4";

  return (
    <div
      role="group"
      aria-label={`Antall ${productName}`}
      className="inline-flex items-center rounded-full border border-border bg-surface shadow-card"
    >
      <button
        type="button"
        onClick={() => onChange(quantity - 1)}
        aria-label={quantity === 1 ? `Fjern ${productName} fra handlelisten` : `Én mindre ${productName}`}
        className={cn(BUTTON, buttonSize, quantity === 1 && "hover:text-danger")}
      >
        {quantity === 1 ? <TrashIcon className={iconSize} /> : <MinusIcon className={iconSize} />}
      </button>
      <span
        aria-live="polite"
        className={cn("text-center font-semibold tabular-nums", isSmall ? "min-w-5 text-sm" : "min-w-7")}
      >
        {quantity}
      </span>
      <button
        type="button"
        onClick={() => onChange(quantity + 1)}
        disabled={quantity >= MAX_QUANTITY}
        aria-label={`Én til ${productName}`}
        className={cn(BUTTON, buttonSize)}
      >
        <PlusIcon className={iconSize} />
      </button>
    </div>
  );
}
