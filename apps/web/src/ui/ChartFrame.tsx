import type { ReactElement, ReactNode } from 'react';

import { UI_TRANSLATION_EN } from './translation';

/**
 * The single SVG chart contract for Phase 9 (REQ-F01-8, DR-108 B).
 *
 * A chart always has a visible title, an accessible name (`ariaLabel`), a text summary and an
 * optional table fallback. It carries no animation and no colour-only encoding: the summary and
 * the child labels say everything the colours do. The frame is fluid (`w-full`) so it works at
 * 375 px and follows `prefers-color-scheme` through `dark:` classes.
 */
export interface ChartFrameProps {
  readonly title: string;
  readonly ariaLabel: string;
  readonly summary: string;
  readonly children?: ReactNode;
  readonly table?: ReactNode;
  readonly viewBox?: string;
}

export function ChartFrame({
  title,
  ariaLabel,
  summary,
  children,
  table,
  viewBox = '0 0 320 180',
}: ChartFrameProps): ReactElement {
  return (
    <figure className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] flex flex-col gap-2 p-3 dark:bg-[var(--card)]">
      <figcaption className="text-base font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
        {title}
      </figcaption>
      <svg
        role="img"
        aria-label={ariaLabel}
        viewBox={viewBox}
        preserveAspectRatio="xMidYMid meet"
        className="h-auto w-full"
      >
        {children}
      </svg>
      <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
        <span className="sr-only">{UI_TRANSLATION_EN.charts.summaryLabel}: </span>
        {summary}
      </p>
      {table === undefined ? null : (
        <div
          role="group"
          aria-label={UI_TRANSLATION_EN.charts.tableCaption}
          className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]"
        >
          {table}
        </div>
      )}
    </figure>
  );
}
