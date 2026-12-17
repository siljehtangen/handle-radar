import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ApiErrorMessage } from "@/components/products/ApiErrorMessage";
import { CheapestCard } from "@/components/products/CheapestCard";
import { PriceHistory } from "@/components/products/PriceHistory";
import { PriceList } from "@/components/products/PriceList";
import { ProductImage } from "@/components/products/ProductImage";
import { ProductSkeleton } from "@/components/products/Skeletons";
import { SearchBar } from "@/components/search/SearchBar";
import { AddToListButton } from "@/components/shopping-list/AddToListButton";
import { BackButton } from "@/components/ui/BackButton";
import { TagIcon } from "@/components/ui/icons";
import { StateMessage } from "@/components/ui/StateMessage";
import { getProduct } from "@/lib/products/api";
import { compareOffers } from "@/lib/products/compare";
import { buildPriceHistory } from "@/lib/products/history";
import { isValidEan } from "@/lib/products/query";
import { getShowOutdated } from "@/lib/preferences";

export const metadata: Metadata = {
  title: "Sammenlign priser",
};

type Params = PageProps<"/produkt/[ean]">["params"];

export default function ProductPage({ params }: PageProps<"/produkt/[ean]">) {
  return (
    <div className="pt-6">
      <div className="mb-8 flex flex-col-reverse gap-4 sm:flex-row sm:items-center sm:justify-between">
        <BackButton />
        <div className="w-full sm:max-w-sm">
          <SearchBar size="compact" />
        </div>
      </div>
      <Suspense fallback={<ProductSkeleton />}>
        <ProductComparison params={params} />
      </Suspense>
    </div>
  );
}

async function ProductComparison({ params }: { params: Params }) {
  const { ean } = await params;
  if (!isValidEan(ean)) notFound();

  const [result, showOutdated] = await Promise.all([getProduct(ean), getShowOutdated()]);
  if (!result.ok) {
    if (result.error === "not-found") notFound();
    return <ApiErrorMessage error={result.error} />;
  }
  if (!result.data) notFound();

  const { product, offers, history } = result.data;
  // Safe here: rendering is already request-time because of params.
  const now = new Date();
  const comparison = compareOffers(offers, now);
  const priceHistory = buildPriceHistory(history, now);
  const cheapestStore = comparison.cheapest[0]?.store.code;
  const initialStore =
    priceHistory?.series.find((s) => s.store.code === cheapestStore)?.store.code ??
    priceHistory?.series[0]?.store.code;

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-12">
      <div className="lg:sticky lg:top-24 lg:self-start">
        <ProductImage
          src={product.image}
          alt={product.name}
          priority
          className="aspect-square rounded-3xl border border-border p-10 shadow-card"
        />
        <div className="mt-6">
          {product.brand && (
            <p className="text-sm font-semibold uppercase tracking-wider text-subtle">{product.brand}</p>
          )}
          <h1 className="mt-1 text-balance text-3xl font-semibold tracking-tight">{product.name}</h1>
          <dl className="mt-4 flex flex-wrap gap-2 text-sm">
            {product.size && <Fact label="Størrelse" value={product.size} />}
            {product.category && <Fact label="Kategori" value={product.category} />}
            <Fact label="EAN" value={product.ean} mono />
          </dl>
          <div className="mt-6">
            <AddToListButton
              product={{ ean: product.ean, name: product.name, image: product.image, size: product.size }}
            />
          </div>
        </div>
      </div>

      <div>
        {comparison.basis === "none" ? (
          <StateMessage icon={<TagIcon className="size-6" />} title="Ingen priser ennå">
            <p>Ingen butikker har registrert en pris på denne varen.</p>
          </StateMessage>
        ) : (
          <>
            {(comparison.basis === "current" || showOutdated) && (
              <CheapestCard
                comparison={comparison}
                quantity={product.quantity}
                now={now}
                showOutdated={showOutdated}
              />
            )}
            <PriceList comparison={comparison} now={now} showOutdated={showOutdated} />
          </>
        )}
        {priceHistory && initialStore && (
          <PriceHistory
            history={priceHistory}
            initialStore={initialStore}
            hasOutdatedStores={comparison.outdated.length > 0}
          />
        )}
      </div>
    </div>
  );
}

function Fact({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center gap-1.5 rounded-full border border-border bg-surface px-3 py-1">
      <dt className="text-muted">{label}</dt>
      <dd className={mono ? "font-mono text-xs" : "font-medium"}>{value}</dd>
    </div>
  );
}
