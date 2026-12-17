import type { Store } from "@/lib/products/types";
import { cn } from "@/lib/cn";

const SIZES = {
  xs: "size-5 rounded-md p-0.5",
  sm: "size-8 rounded-lg p-1",
  md: "size-10 rounded-xl p-1.5",
  lg: "size-14 rounded-2xl p-2",
} as const;

/** Store logo on a white tile, so logos stay legible in dark mode too. */
export function StoreLogo({ store, size = "md" }: { store: Store; size?: keyof typeof SIZES }) {
  return (
    <span
      className={cn(
        "flex shrink-0 items-center justify-center border border-border bg-white text-xs font-semibold text-neutral-700",
        SIZES[size],
      )}
    >
      {store.logo ? (
        // Logos are small SVGs from kassal.app; next/image adds nothing here.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={store.logo} alt="" className="size-full object-contain" loading="lazy" />
      ) : (
        <span aria-hidden="true">{store.name.slice(0, 2).toUpperCase()}</span>
      )}
    </span>
  );
}
