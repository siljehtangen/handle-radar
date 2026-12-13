const LOCALE = "nb-NO";
const TIME_ZONE = "Europe/Oslo";

const priceFormat = new Intl.NumberFormat(LOCALE, {
  style: "currency",
  currency: "NOK",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/** "19,90 kr" */
export function formatPrice(nok: number): string {
  return priceFormat.format(nok);
}

const calendarDay = new Intl.DateTimeFormat("en-CA", {
  timeZone: TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const clockTime = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
});
const fullDate = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  dateStyle: "long",
  timeStyle: "short",
});

/** Whole calendar days between two instants, as seen in Norway. */
function calendarDaysBetween(from: Date, to: Date): number {
  const toUtcMidnight = (date: Date) => Date.parse(`${calendarDay.format(date)}T00:00:00Z`);
  return Math.round((toUtcMidnight(to) - toUtcMidnight(from)) / 86_400_000);
}

/**
 * Short, human friendly "last updated" text:
 * "i dag kl. 09:10", "i går", "for 5 dager siden", "for 3 måneder siden", "for 2 år siden".
 */
export function formatUpdated(iso: string, now: Date): string {
  const date = new Date(iso);
  const days = Math.max(0, calendarDaysBetween(date, now));

  // Written by hand: Intl.RelativeTimeFormat says "døgn" in Norwegian, which
  // reads oddly for "last updated" labels.
  if (days === 0) return `i dag kl. ${clockTime.format(date)}`;
  if (days === 1) return "i går";
  if (days < 30) return `for ${days} dager siden`;
  if (days < 365) {
    const months = Math.floor(days / 30);
    return months === 1 ? "for 1 måned siden" : `for ${months} måneder siden`;
  }
  const years = Math.floor(days / 365);
  return years === 1 ? "for 1 år siden" : `for ${years} år siden`;
}

const monthYear = new Intl.DateTimeFormat(LOCALE, {
  timeZone: TIME_ZONE,
  month: "long",
  year: "numeric",
});

/** "april 2023" – for prices that are so old the exact day doesn't matter. */
export function formatMonthYear(iso: string): string {
  return monthYear.format(new Date(iso));
}

/** "13. desember 2026 kl. 09:10" – for tooltips and screen readers. */
export function formatFullDate(iso: string): string {
  return fullDate.format(new Date(iso));
}

const listFormat = new Intl.ListFormat(LOCALE, { style: "long", type: "conjunction" });

/** "Kiwi, Coop og Meny" */
export function formatList(items: string[]): string {
  return listFormat.format(items);
}
