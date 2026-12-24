import type { ReactElement } from 'react';

/**
 * The hand-rolled SVG series primitives used by the Trends charts (REQ-F04-9, DR-108 B).
 *
 * No chart library and no animation: every geometry helper is a pure function from the series
 * values and a viewBox box to numbers, so the drawing is unit-testable. Series always differ by
 * marker shape or line dash as well as by tone, and every chart's visible summary and legend
 * carry the same information as text (never colour alone).
 */
export interface ChartBox {
  readonly width: number;
  readonly height: number;
  readonly padding: number;
}

export const DEFAULT_BOX: ChartBox = Object.freeze({ width: 300, height: 160, padding: 16 });

export interface ChartPoint {
  readonly index: number;
  readonly x: number;
  readonly y: number;
  readonly value: number;
}

export interface NumericDomain {
  readonly min: number;
  readonly max: number;
}

/** The padded min/max of a series; a flat series gets a non-zero span so it stays drawable. */
export function niceDomain(values: readonly (number | null)[]): NumericDomain {
  const numeric = values.filter(
    (value): value is number => typeof value === 'number' && Number.isFinite(value),
  );

  if (numeric.length === 0) {
    return { min: 0, max: 1 };
  }

  const min = Math.min(...numeric);
  const max = Math.max(...numeric);

  if (min === max) {
    return { min: min - 1, max: max + 1 };
  }

  return { min, max };
}

export function xAt(index: number, count: number, box: ChartBox = DEFAULT_BOX): number {
  if (count <= 1) {
    return box.width / 2;
  }

  return box.padding + (index / (count - 1)) * (box.width - box.padding * 2);
}

export function yAt(value: number, domain: NumericDomain, box: ChartBox = DEFAULT_BOX): number {
  const top = box.padding;
  const bottom = box.height - box.padding;

  if (domain.max <= domain.min) {
    return (top + bottom) / 2;
  }

  return bottom - ((value - domain.min) / (domain.max - domain.min)) * (bottom - top);
}

/** Coordinates of a value series over an index scale; `null` entries are gaps. */
export function lineCoordinates(
  values: readonly (number | null)[],
  box: ChartBox = DEFAULT_BOX,
  domain: NumericDomain = niceDomain(values),
): readonly (ChartPoint | null)[] {
  return values.map((value, index) =>
    typeof value === 'number' && Number.isFinite(value)
      ? {
          index,
          x: xAt(index, values.length, box),
          y: yAt(value, domain, box),
          value,
        }
      : null,
  );
}

/**
 * The polyline path of a value series: one `M`/`L` run per contiguous stretch of values, so a
 * `null` in the middle breaks the line instead of drawing through zero.
 */
export function linePath(
  values: readonly (number | null)[],
  box: ChartBox = DEFAULT_BOX,
  domain: NumericDomain = niceDomain(values),
): string {
  const points = lineCoordinates(values, box, domain);
  const parts: string[] = [];
  let open = false;

  for (const point of points) {
    if (point === null) {
      open = false;
      continue;
    }

    parts.push(`${open ? 'L' : 'M'}${point.x.toFixed(2)},${point.y.toFixed(2)}`);
    open = true;
  }

  return parts.join(' ');
}

export interface BarRect {
  readonly index: number;
  readonly series: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly value: number;
}

/** Grouped bar geometry: one rect per value, `null` and non-positive values draw nothing. */
export function barRects(
  series: readonly (readonly (number | null)[])[],
  box: ChartBox = DEFAULT_BOX,
  domain?: NumericDomain,
): readonly BarRect[] {
  const count = Math.max(0, ...series.map((values) => values.length));
  const all = series.flatMap((values) => [...values]);
  const range = domain ?? { min: 0, max: niceDomain(all).max };
  const baseline = yAt(0, range, box);
  const groupWidth = count <= 0 ? 0 : (box.width - box.padding * 2) / count;
  const barWidth = series.length === 0 ? 0 : Math.max(1, (groupWidth * 0.72) / series.length);
  const rects: BarRect[] = [];

  series.forEach((values, seriesIndex) => {
    values.forEach((value, index) => {
      if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
        return;
      }

      const left = box.padding + index * groupWidth + groupWidth * 0.14 + seriesIndex * barWidth;
      const top = yAt(value, range, box);

      rects.push({
        index,
        series: seriesIndex,
        x: left,
        y: top,
        width: barWidth,
        height: Math.max(0, baseline - top),
        value,
      });
    });
  });

  return rects;
}

export interface TimelineEntry {
  readonly date: string;
  readonly value: number;
  readonly status?: string;
}

export interface TimelinePoint {
  readonly x: number;
  readonly y: number;
  readonly entry: TimelineEntry;
}

/** Timeline dots by real date position, severity on the vertical axis. */
export function timelineGeometry(
  entries: readonly TimelineEntry[],
  box: ChartBox = DEFAULT_BOX,
): readonly TimelinePoint[] {
  if (entries.length === 0) {
    return [];
  }

  const dated = entries.map((entry) => ({
    entry,
    ms: Date.parse(`${entry.date}T00:00:00.000Z`),
  }));
  const valid = dated.filter((item) => Number.isFinite(item.ms));
  const minMs = Math.min(...valid.map((item) => item.ms));
  const maxMs = Math.max(...valid.map((item) => item.ms));
  const domain = niceDomain(entries.map((entry) => entry.value));

  return dated.map(({ entry, ms }) => {
    const x =
      !Number.isFinite(ms) || maxMs <= minMs
        ? box.width / 2
        : box.padding + ((ms - minMs) / (maxMs - minMs)) * (box.width - box.padding * 2);

    return { x, y: yAt(entry.value, domain, box), entry };
  });
}

/** The width of one histogram bar for `count` categories. */
export function histogramBarWidth(count: number, box: ChartBox = DEFAULT_BOX): number {
  if (count <= 0) {
    return 0;
  }

  return ((box.width - box.padding * 2) / count) * 0.72;
}

/** The pure bar geometry of histogram counts (no `null` handling needed: counts are >= 0). */
export function histogramRects(
  counts: readonly number[],
  box: ChartBox = DEFAULT_BOX,
): readonly BarRect[] {
  return barRects([counts], box, { min: 0, max: Math.max(1, ...counts) });
}

export interface BarSeriesProps {
  readonly series: readonly {
    readonly id: string;
    readonly values: readonly (number | null)[];
    readonly opacity?: number;
  }[];
  readonly box?: ChartBox;
  readonly domain?: NumericDomain;
}

/** Grouped bars: each series differs by opacity and carries its own `data-series` name. */
export function BarSeries({ series, box = DEFAULT_BOX, domain }: BarSeriesProps): ReactElement {
  const rects = barRects(
    series.map((item) => item.values),
    box,
    domain,
  );

  return (
    <g>
      {rects.map((rect) => {
        const spec = series[rect.series];
        const opacity = spec?.opacity ?? (rect.series === 0 ? 0.45 : 0.9);

        return (
          <rect
            key={`${spec?.id ?? rect.series}-${rect.index}`}
            data-series={spec?.id ?? String(rect.series)}
            data-index={rect.index}
            data-value={String(rect.value)}
            x={rect.x}
            y={rect.y}
            width={rect.width}
            height={rect.height}
            fill="currentColor"
            fillOpacity={opacity}
          />
        );
      })}
    </g>
  );
}

export interface LineSeriesSpec {
  readonly id: string;
  readonly points: readonly { readonly date: string; readonly value: number }[];
  readonly marker: 'circle' | 'square' | 'triangle';
  readonly dash?: string;
}

export interface LineSeriesProps {
  readonly series: readonly LineSeriesSpec[];
  readonly box?: ChartBox;
  readonly domain?: NumericDomain;
}

/** Lines over a shared date scale: each series has its own marker shape and dash pattern. */
export function LineSeries({ series, box = DEFAULT_BOX, domain }: LineSeriesProps): ReactElement {
  const allDates = [
    ...new Set(series.flatMap((spec) => spec.points.map((point) => point.date))),
  ].sort();
  const allValues = series.flatMap((spec) => spec.points.map((point) => point.value));
  const range = domain ?? niceDomain(allValues);
  const minMs = Math.min(
    ...allDates.map((date) => Date.parse(`${date}T00:00:00.000Z`)),
    Number.POSITIVE_INFINITY,
  );
  const maxMs = Math.max(
    ...allDates.map((date) => Date.parse(`${date}T00:00:00.000Z`)),
    Number.NEGATIVE_INFINITY,
  );

  function xFor(date: string): number {
    const ms = Date.parse(`${date}T00:00:00.000Z`);

    if (
      !Number.isFinite(ms) ||
      !Number.isFinite(minMs) ||
      !Number.isFinite(maxMs) ||
      maxMs <= minMs
    ) {
      return box.width / 2;
    }

    return box.padding + ((ms - minMs) / (maxMs - minMs)) * (box.width - box.padding * 2);
  }

  return (
    <g>
      {series.map((spec) => {
        const ordered = [...spec.points].sort((left, right) =>
          left.date === right.date ? 0 : left.date < right.date ? -1 : 1,
        );
        return (
          <g key={spec.id} data-series={spec.id}>
            <polyline
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray={spec.dash}
              points={ordered
                .map(
                  (point) =>
                    `${xFor(point.date).toFixed(2)},${yAt(point.value, range, box).toFixed(2)}`,
                )
                .join(' ')}
            />
            {ordered.map((point) => {
              const cx = xFor(point.date);
              const cy = yAt(point.value, range, box);
              const size = 3;

              if (spec.marker === 'square') {
                return (
                  <rect
                    key={`${spec.id}-${point.date}`}
                    data-date={point.date}
                    data-value={String(point.value)}
                    x={cx - size}
                    y={cy - size}
                    width={size * 2}
                    height={size * 2}
                    fill="currentColor"
                  />
                );
              }

              if (spec.marker === 'triangle') {
                return (
                  <polygon
                    key={`${spec.id}-${point.date}`}
                    data-date={point.date}
                    data-value={String(point.value)}
                    points={`${cx},${cy - size - 1} ${cx + size + 1},${cy + size} ${cx - size - 1},${cy + size}`}
                    fill="currentColor"
                  />
                );
              }

              return (
                <circle
                  key={`${spec.id}-${point.date}`}
                  data-date={point.date}
                  data-value={String(point.value)}
                  cx={cx}
                  cy={cy}
                  r={size}
                  fill="currentColor"
                />
              );
            })}
          </g>
        );
      })}
    </g>
  );
}

export interface HistogramProps {
  readonly entries: readonly { readonly id: string; readonly count: number }[];
  readonly box?: ChartBox;
}

/** Vertical count bars (a histogram of challenge frequencies). */
export function Histogram({ entries, box = DEFAULT_BOX }: HistogramProps): ReactElement {
  const rects = histogramRects(
    entries.map((entry) => entry.count),
    box,
  );

  return (
    <g data-series="counts">
      {rects.map((rect) => (
        <rect
          key={entries[rect.index]?.id ?? String(rect.index)}
          data-id={entries[rect.index]?.id ?? ''}
          data-value={String(rect.value)}
          x={rect.x}
          y={rect.y}
          width={rect.width}
          height={rect.height}
          fill="currentColor"
          fillOpacity={0.7}
        />
      ))}
    </g>
  );
}

export interface TimelineDotsProps {
  readonly entries: readonly TimelineEntry[];
  readonly box?: ChartBox;
  readonly shape?: 'circle' | 'square' | 'triangle';
}

/** Timeline dots: x is the date, y the severity; shapes differ by status when supplied. */
export function TimelineDots({
  entries,
  box = DEFAULT_BOX,
  shape = 'circle',
}: TimelineDotsProps): ReactElement {
  const points = timelineGeometry(entries, box);

  return (
    <g>
      {points.map((point, index) => {
        const status = point.entry.status;
        const marker = status === 'amber' ? 'square' : status === 'red' ? 'triangle' : shape;
        const key = `${point.entry.date}-${String(point.entry.value)}-${String(index)}`;

        if (marker === 'square') {
          return (
            <rect
              key={key}
              data-date={point.entry.date}
              data-value={String(point.entry.value)}
              data-status={status}
              x={point.x - 3}
              y={point.y - 3}
              width={6}
              height={6}
              fill="currentColor"
            />
          );
        }

        if (marker === 'triangle') {
          return (
            <polygon
              key={key}
              data-date={point.entry.date}
              data-value={String(point.entry.value)}
              data-status={status}
              points={`${point.x},${point.y - 4} ${point.x + 4},${point.y + 3} ${point.x - 4},${point.y + 3}`}
              fill="currentColor"
            />
          );
        }

        return (
          <circle
            key={key}
            data-date={point.entry.date}
            data-value={String(point.entry.value)}
            data-status={status}
            cx={point.x}
            cy={point.y}
            r={3}
            fill="currentColor"
          />
        );
      })}
    </g>
  );
}
