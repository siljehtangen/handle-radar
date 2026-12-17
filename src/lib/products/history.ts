import { osloDay } from "@/lib/format";
import { getFreshness } from "./compare";
import type { Store, StorePriceHistory } from "./types";

/** How far back the price history chart looks. */
export const HISTORY_WINDOW_DAYS = 30;

export interface HistorySeries {
  store: Store;
  /**
   * The store's price on each day in `PriceHistory.days`. A price holds until
   * the next observation. `null` before the first and after the last one.
   */
  prices: (number | null)[];
  /** The newest observed price. */
  current: number;
  lowest: number;
  highest: number;
  /** Current price minus the first price in the window, in NOK. */
  change: number;
}

export interface PriceHistory {
  /** Consecutive Norwegian calendar days, "YYYY-MM-DD", oldest first. */
  days: string[];
  /** Cheapest current price first. */
  series: HistorySeries[];
  lowest: number;
  highest: number;
}

const toOre = (nok: number) => Math.round(nok * 100);

function addDays(dayKey: string, days: number): string {
  const date = new Date(`${dayKey}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function daysFrom(first: string, last: string): string[] {
  const days: string[] = [];
  for (let day = first; day <= last; day = addDays(day, 1)) days.push(day);
  return days;
}

interface PreparedSeries {
  store: Store;
  /** Price per day, for days with an observation inside the window. */
  byDay: Map<string, number>;
  /** The last price seen before the window starts, if any. */
  carriedIn: number | null;
  firstDay: string;
  lastDay: string;
  current: number;
}

function prepare(history: StorePriceHistory, windowStart: string): PreparedSeries | null {
  const byDay = new Map<string, number>();
  let carriedIn: number | null = null;

  // Points are oldest first, so a later point on the same day wins.
  for (const point of history.points) {
    const day = osloDay(new Date(point.date));
    if (day < windowStart) carriedIn = point.price;
    else byDay.set(day, point.price);
  }

  const observedDays = [...byDay.keys()];
  const newest = history.points.at(-1);
  if (observedDays.length === 0 || !newest) return null;

  return {
    store: history.store,
    byDay,
    carriedIn,
    firstDay: carriedIn === null ? observedDays[0] : windowStart,
    lastDay: observedDays.at(-1) ?? windowStart,
    current: newest.price,
  };
}

function toSeries(prepared: PreparedSeries, days: string[]): HistorySeries {
  const prices: (number | null)[] = [];
  let price = prepared.carriedIn;
  for (const day of days) {
    price = prepared.byDay.get(day) ?? price;
    const isObserved = day >= prepared.firstDay && day <= prepared.lastDay;
    prices.push(isObserved ? price : null);
  }

  const known = prices.filter((value): value is number => value !== null);
  const first = known[0] ?? prepared.current;
  return {
    store: prepared.store,
    prices,
    current: prepared.current,
    lowest: Math.min(...known),
    highest: Math.max(...known),
    change: (toOre(prepared.current) - toOre(first)) / 100,
  };
}

/**
 * Lines up each store's recent prices on a shared daily axis for charting.
 * Stores without a current price are left out: their history is from a
 * different time and would stretch the chart over years.
 *
 * Returns null when there is less than two days of history to show.
 */
export function buildPriceHistory(histories: StorePriceHistory[], now: Date): PriceHistory | null {
  const windowStart = addDays(osloDay(now), -(HISTORY_WINDOW_DAYS - 1));

  const prepared: PreparedSeries[] = [];
  for (const history of histories) {
    const newest = history.points.at(-1);
    if (!newest || getFreshness(newest.date, now) === "outdated") continue;
    const series = prepare(history, windowStart);
    if (series) prepared.push(series);
  }
  if (prepared.length === 0) return null;

  const firstDay = prepared.map((s) => s.firstDay).sort()[0];
  const lastDay = prepared.map((s) => s.lastDay).sort().at(-1) ?? firstDay;
  const days = daysFrom(firstDay, lastDay);
  if (days.length < 2) return null;

  const series = prepared
    .map((s) => toSeries(s, days))
    .sort((a, b) => a.current - b.current || a.store.name.localeCompare(b.store.name, "nb"));

  return {
    days,
    series,
    lowest: Math.min(...series.map((s) => s.lowest)),
    highest: Math.max(...series.map((s) => s.highest)),
  };
}

/** Stores whose price moved at some point in the window. */
export function storesWithChanges(history: PriceHistory): HistorySeries[] {
  return history.series.filter((s) => toOre(s.lowest) !== toOre(s.highest));
}
