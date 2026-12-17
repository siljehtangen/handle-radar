# Handleradar

Compare Norwegian grocery prices across stores (Kiwi, Meny, Oda, Spar, Joker, Bunnpris, Coop …) and see when each price was last updated. Data from the [Kassalapp API](https://kassal.app/api).

## Getting started

```bash
cp .env.example .env.local   # then add your Kassalapp API key
npm install
npm run dev                  # http://localhost:3000
```

| Script              | What it does                     |
| ------------------- | -------------------------------- |
| `npm run dev`       | Development server               |
| `npm run build`     | Production build                 |
| `npm test`          | Unit tests (Vitest)              |
| `npm run typecheck` | TypeScript check                 |
| `npm run lint`      | ESLint                           |

## How it works

- **Search** (`/?q=…`): live search while typing. Results are grouped per product (EAN), and each card shows the cheapest store found.
- **Product** (`/produkt/[ean]`): every store's price for that exact product, cheapest first, with when each price was last checked.
- **Shopping list** (`/handleliste`): add products with **+** on a result card or on the product page. The list shows the cheapest store for everything on it, the total in every store, and what it costs if you buy each item where it's cheapest. The list is kept in the browser (localStorage, no login). Prices for the whole list come from one cached call to Kassalapp's bulk endpoint, through `GET /api/priser?ean=…`, so the API key stays on the server.
- **Price per kg/l**: result cards and the cheapest-store card show the price per kilo, litre or piece, worked out from the pack size. Search results can be sorted by relevance, lowest price, or price per kg/l (`?sort=pris` / `?sort=enhetspris`). The kg/l sort compares like with like: products are grouped by unit, and products without a known pack size go last. A new search keeps the chosen sort.
- **Price history**: each product page shows how prices have moved in each store over the last 30 days (Kassalapp keeps about 25 daily prices per store). The cheapest store is highlighted; pick another store in the table under the chart to highlight it instead. Hover, tap or use the arrow keys to read every store's price on a given day.
- **Freshness**: prices older than 30 days count as *outdated* (e.g. Kiwi and Coop, which Kassalapp stopped updating in 2023). They are hidden by default and never win "cheapest" while any store has a recent price. Thresholds live in `src/lib/products/compare.ts`.
- **"Vis eldre priser" toggle**: shows outdated prices too, ranked in the same list and marked "Gammel pris" with their month and year. The choice is saved in a cookie (`src/app/actions.ts`), so it follows the user between pages.

## Structure

```
src/
  app/                    Routes (Next.js App Router, Cache Components)
  components/
    layout/               Header and footer
    search/               Search field, shared search state, suggestions, sort control
    shopping-list/        Add-to-list button, quantity stepper, list page and totals
    products/             Product cards, cheapest-store card, price list, price history chart
    ui/                   Generic UI (icons, state messages, buttons)
  lib/
    kassalapp/            Server-only API client + raw response types
    products/             Domain model, normalisation, comparison, sorting, unit prices, price history (unit tested)
    chart.ts              Price axis scale for charts (unit tested)
    shopping-list/        List storage, list operations, basket totals (unit tested)
    format.ts             NOK and "last updated" formatting (Norwegian)
```

The API key is only read on the server (`server-only`), so it never reaches the browser. Responses are cached for 15 minutes (the `prices` profile in `next.config.ts`) to stay well under Kassalapp's limit of 60 requests per minute. Errors are never cached.
