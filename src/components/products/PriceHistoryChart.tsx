"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { priceScale } from "@/lib/chart";
import { cn } from "@/lib/cn";
import { formatAxisPrice, formatLongDay, formatPrice, formatShortDay } from "@/lib/format";
import type { HistorySeries, PriceHistory } from "@/lib/products/history";

const HEIGHT = 240;
const MARGIN = { top: 16, right: 80, bottom: 30, left: 56 };

/** Tracks an element's rendered width, so the SVG is drawn at its real size. */
function useWidth<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setWidth(Math.floor(entry.contentRect.width)));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return [ref, width] as const;
}

/** Step line: a price holds flat until the day it changes. Gaps break the line. */
function stepPath(prices: (number | null)[], x: (i: number) => number, y: (price: number) => number) {
  let path = "";
  let previous: number | null = null;
  prices.forEach((price, i) => {
    if (price === null) {
      previous = null;
      return;
    }
    path += previous === null ? `M${x(i)},${y(price)}` : `H${x(i)}V${y(price)}`;
    previous = price;
  });
  return path;
}

function lastIndex(prices: (number | null)[]): number {
  for (let i = prices.length - 1; i >= 0; i--) if (prices[i] !== null) return i;
  return -1;
}

interface Props {
  history: PriceHistory;
  highlighted: string;
}

export function PriceHistoryChart({ history, highlighted }: Props) {
  const [containerRef, width] = useWidth<HTMLDivElement>();
  const [activeDay, setActiveDay] = useState<number | null>(null);

  const { days } = history;
  const plotWidth = Math.max(0, width - MARGIN.left - MARGIN.right);
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom;
  const scale = priceScale(history.lowest, history.highest);

  const x = (i: number) => MARGIN.left + (days.length > 1 ? (i / (days.length - 1)) * plotWidth : 0);
  const y = (price: number) =>
    MARGIN.top + plotHeight - ((price - scale.min) / (scale.max - scale.min)) * plotHeight;

  // Draw the highlighted store last, so it sits on top of the others.
  const ordered = [
    ...history.series.filter((s) => s.store.code !== highlighted),
    ...history.series.filter((s) => s.store.code === highlighted),
  ];
  const focus = history.series.find((s) => s.store.code === highlighted);
  const focusEnd = focus ? lastIndex(focus.prices) : -1;

  function dayAt(clientX: number, target: Element): number {
    const left = target.getBoundingClientRect().left;
    const ratio = (clientX - left - MARGIN.left) / Math.max(1, plotWidth);
    return Math.min(days.length - 1, Math.max(0, Math.round(ratio * (days.length - 1))));
  }

  function onPointerMove(event: PointerEvent<SVGSVGElement>) {
    setActiveDay(dayAt(event.clientX, event.currentTarget));
  }

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    const current = activeDay ?? days.length - 1;
    const next =
      event.key === "ArrowLeft"
        ? current - 1
        : event.key === "ArrowRight"
          ? current + 1
          : event.key === "Home"
            ? 0
            : event.key === "End"
              ? days.length - 1
              : null;
    if (next === null) return;
    event.preventDefault();
    setActiveDay(Math.min(days.length - 1, Math.max(0, next)));
  }

  const midDay = Math.floor((days.length - 1) / 2);
  const xTicks = days.length > 4 ? [0, midDay, days.length - 1] : [0, days.length - 1];

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="group"
      aria-label="Prisgraf. Bruk piltastene for å se prisene dag for dag."
      onKeyDown={onKeyDown}
      onFocus={() => setActiveDay((day) => day ?? days.length - 1)}
      onBlur={() => setActiveDay(null)}
      className="relative rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring"
      style={{ height: HEIGHT }}
    >
      {width > 0 && (
        <svg
          width={width}
          height={HEIGHT}
          aria-hidden="true"
          className="block touch-pan-y select-none"
          onPointerMove={onPointerMove}
          onPointerDown={onPointerMove}
          onPointerLeave={() => setActiveDay(null)}
        >
          {/* Gridlines and price ticks */}
          {scale.ticks.map((tick) => (
            <g key={tick}>
              <line
                x1={MARGIN.left}
                x2={MARGIN.left + plotWidth}
                y1={y(tick)}
                y2={y(tick)}
                className="stroke-border"
                strokeWidth={1}
                shapeRendering="crispEdges"
              />
              <text
                x={MARGIN.left - 10}
                y={y(tick)}
                dy="0.32em"
                textAnchor="end"
                className="fill-muted text-[11px] tabular-nums"
              >
                {formatAxisPrice(tick)}
              </text>
            </g>
          ))}

          {/* Date ticks */}
          {xTicks.map((i, index) => (
            <text
              key={i}
              x={x(i)}
              y={HEIGHT - 8}
              textAnchor={index === 0 ? "start" : index === xTicks.length - 1 ? "end" : "middle"}
              className="fill-muted text-[11px]"
            >
              {formatShortDay(days[i])}
            </text>
          ))}

          {/* Crosshair */}
          {activeDay !== null && (
            <line
              x1={x(activeDay)}
              x2={x(activeDay)}
              y1={MARGIN.top}
              y2={MARGIN.top + plotHeight}
              className="stroke-subtle"
              strokeWidth={1}
              shapeRendering="crispEdges"
            />
          )}

          {/* Lines */}
          {ordered.map((series) => {
            const isFocus = series.store.code === highlighted;
            return (
              <path
                key={series.store.code}
                d={stepPath(series.prices, x, y)}
                fill="none"
                strokeWidth={isFocus ? 2.5 : 2}
                strokeLinejoin="round"
                strokeLinecap="round"
                className={cn(
                  "transition-[stroke,opacity] duration-200",
                  isFocus ? "stroke-brand" : "stroke-subtle opacity-45",
                )}
              />
            );
          })}

          {/* Current price at the end of the highlighted line */}
          {focus && focusEnd >= 0 && activeDay === null && (
            <g>
              <circle
                cx={x(focusEnd)}
                cy={y(focus.current)}
                r={5}
                strokeWidth={2}
                className="fill-brand stroke-surface"
              />
              <text
                x={x(focusEnd) + 10}
                y={y(focus.current)}
                dy="0.32em"
                className="fill-foreground text-xs font-semibold tabular-nums"
              >
                {formatPrice(focus.current)}
              </text>
            </g>
          )}

          {/* Markers where the crosshair meets each line */}
          {activeDay !== null &&
            ordered.map((series) => {
              const price = series.prices[activeDay];
              if (price === null) return null;
              const isFocus = series.store.code === highlighted;
              return (
                <circle
                  key={series.store.code}
                  cx={x(activeDay)}
                  cy={y(price)}
                  r={isFocus ? 5 : 4}
                  strokeWidth={2}
                  className={cn("stroke-surface", isFocus ? "fill-brand" : "fill-subtle")}
                />
              );
            })}
        </svg>
      )}

      {activeDay !== null && width > 0 && (
        <Tooltip
          day={days[activeDay]}
          rows={history.series}
          dayIndex={activeDay}
          highlighted={highlighted}
          left={x(activeDay)}
          containerWidth={width}
        />
      )}
    </div>
  );
}

function Tooltip({
  day,
  rows,
  dayIndex,
  highlighted,
  left,
  containerWidth,
}: {
  day: string;
  rows: HistorySeries[];
  dayIndex: number;
  highlighted: string;
  left: number;
  containerWidth: number;
}) {
  const entries = rows
    .map((series) => ({ series, price: series.prices[dayIndex] }))
    .filter((entry): entry is { series: HistorySeries; price: number } => entry.price !== null)
    .sort((a, b) => a.price - b.price);

  // Keep the tooltip beside the crosshair, on whichever side has room.
  const onRight = left < containerWidth / 2;

  return (
    <div
      aria-live="polite"
      className="pointer-events-none absolute top-2 z-10 w-52 rounded-xl border border-border bg-surface p-3 text-sm shadow-card"
      style={onRight ? { left: left + 12 } : { right: containerWidth - left + 12 }}
    >
      <p className="mb-2 text-xs font-medium text-muted first-letter:uppercase">{formatLongDay(day)}</p>
      <ul className="space-y-1.5">
        {entries.map(({ series, price }) => (
          <li key={series.store.code} className="flex items-center gap-2">
            <LineKey highlighted={series.store.code === highlighted} />
            <span className="font-semibold tabular-nums">{formatPrice(price)}</span>
            <span className="truncate text-muted">{series.store.name}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** A short stroke in the line's colour, used to key stores to their line. */
export function LineKey({ highlighted }: { highlighted: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cn("h-0.5 w-3.5 shrink-0 rounded-full", highlighted ? "bg-brand" : "bg-subtle/60")}
    />
  );
}
