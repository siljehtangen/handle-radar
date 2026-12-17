import { Suspense } from "react";
import { ApiErrorMessage } from "@/components/products/ApiErrorMessage";
import { OutdatedToggle } from "@/components/products/OutdatedToggle";
import { ProductCard } from "@/components/products/ProductCard";
import { ResultsSkeleton } from "@/components/products/Skeletons";
import { PendingResults } from "@/components/search/PendingResults";
import { SearchBar } from "@/components/search/SearchBar";
import { SortControl } from "@/components/search/SortControl";
import { SuggestionLink } from "@/components/search/SuggestionLink";
import { ClockIcon, SearchIcon, TagIcon } from "@/components/ui/icons";
import { StateMessage } from "@/components/ui/StateMessage";
import { getShowOutdated } from "@/lib/preferences";
import { OUTDATED_AFTER_DAYS } from "@/lib/products/compare";
import { searchProducts } from "@/lib/products/api";
import { normalizeQuery } from "@/lib/products/query";
import { parseSort, sortResults } from "@/lib/products/sort";

type SearchParams = PageProps<"/">["searchParams"];

const POPULAR_SEARCHES = [
  "Lettmelk",
  "Egg",
  "Smør",
  "Norvegia",
  "Kaffe",
  "Bananer",
  "Grandiosa",
  "Kneippbrød",
  "Pålegg",
  "Coca-Cola",
];

const HOW_IT_WORKS = [
  { icon: SearchIcon, title: "Søk etter en vare", body: "Skriv navnet på varen – resultatene dukker opp mens du skriver." },
  { icon: TagIcon, title: "Se billigste butikk", body: "Vi sammenligner prisen hos alle kjedene og fremhever den billigste." },
  { icon: ClockIcon, title: "Sjekk at prisen er fersk", body: "Hver pris viser når den sist ble oppdatert, så du vet hva du kan stole på." },
];

export default function HomePage({ searchParams }: PageProps<"/">) {
  return (
    <>
      <section className="mx-auto max-w-3xl pb-10 pt-12 text-center sm:pt-16">
        <h1 className="text-balance text-4xl font-semibold tracking-tight sm:text-5xl">
          Hvor er varen <span className="text-brand">billigst</span>?
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-pretty text-lg text-muted">
          Sammenlign dagligvarepriser hos Kiwi, Meny, Oda, Spar, Joker, Bunnpris og flere – med
          tidspunkt for når hver pris sist ble oppdatert.
        </p>
        <div className="mt-8">
          <Suspense fallback={<SearchBar live />}>
            <HeroSearchBar searchParams={searchParams} />
          </Suspense>
        </div>
      </section>

      <PendingResults>
        <Suspense fallback={<ResultsSkeleton />}>
          <SearchResults searchParams={searchParams} />
        </Suspense>
      </PendingResults>
    </>
  );
}

async function HeroSearchBar({ searchParams }: { searchParams: SearchParams }) {
  const query = normalizeQuery((await searchParams).q);
  return <SearchBar initialQuery={query} live autoFocus={!query} />;
}

async function SearchResults({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const query = normalizeQuery(params.q);
  if (!query) return <Welcome />;
  const sort = parseSort(params.sort);

  const [result, showOutdated] = await Promise.all([searchProducts(query), getShowOutdated()]);
  if (!result.ok) return <ApiErrorMessage error={result.error} />;

  if (result.data.length === 0) {
    return (
      <StateMessage icon={<SearchIcon className="size-6" />} title={`Ingen treff på «${query}»`}>
        <p>Sjekk stavemåten, eller prøv et mer generelt ord – for eksempel «melk» i stedet for «helmelk 1,75 l».</p>
      </StateMessage>
    );
  }

  // Safe here: rendering is already request-time because of searchParams.
  const now = new Date();
  const items = sortResults(result.data, sort, now, showOutdated);

  return (
    <section aria-labelledby="results-heading">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
        <h2 id="results-heading" className="text-lg font-semibold">
          {items.length} {items.length === 1 ? "vare" : "varer"} for «{query}»
        </h2>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <SortControl query={query} active={sort} />
          <OutdatedToggle
            enabled={showOutdated}
            description={`Ta med butikker som ikke er oppdatert på over ${OUTDATED_AFTER_DAYS} dager`}
          />
        </div>
      </div>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {items.map((item) => (
          <li key={item.product.ean} className="flex">
            <ProductCard item={item} now={now} showOutdated={showOutdated} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Welcome() {
  return (
    <div className="mx-auto max-w-4xl">
      <div className="text-center">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-subtle">Populære søk</h2>
        <ul className="mt-4 flex flex-wrap justify-center gap-2">
          {POPULAR_SEARCHES.map((term) => (
            <li key={term}>
              <SuggestionLink
                query={term}
                className="inline-block rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium shadow-card transition hover:border-brand hover:text-brand focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring"
              >
                {term}
              </SuggestionLink>
            </li>
          ))}
        </ul>
      </div>

      <ol className="mt-14 grid gap-4 sm:grid-cols-3">
        {HOW_IT_WORKS.map(({ icon: Icon, title, body }, index) => (
          <li key={title} className="rounded-2xl border border-border bg-surface p-5 shadow-card">
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
                <Icon className="size-5" />
              </span>
              <span className="text-sm font-semibold text-subtle">Steg {index + 1}</span>
            </div>
            <h3 className="mt-4 font-semibold">{title}</h3>
            <p className="mt-1 text-sm text-muted">{body}</p>
          </li>
        ))}
      </ol>
    </div>
  );
}
