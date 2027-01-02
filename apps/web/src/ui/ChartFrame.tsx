import type { ReactElement, ReactNode } from 'react';

import { Card } from '../components/ui/card';
import { UI_TRANSLATION_EN } from './translation';

/**
 * The single SVG chart contract for Phase 9 (REQ-F01-8, DR-108 B).
 *
 * A chart always has a visible title, an accessible name (`ariaLabel`), a text summary and an
 * optional table fallback. It carries no animation and no colour-only encoding: the summary and
 * the child labels say everything the colours do. The frame is a shadcn `Card` and is fluid
 * (`w-full`) so it works at 375 px; dark mode follows the semantic tokens.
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
    <Card asChild>
      <figure className="flex flex-col gap-3 p-4">
        <figcaption className="font-semibold leading-snug text-[var(--foreground)]">
          {title}
        </figcaption>
        <svg
          role="img"
          aria-label={ariaLabel}
          viewBox={viewBox}
          preserveAspectRatio="xMidYMid meet"
          className="h-auto w-full text-[var(--primary-strong)]"
        >
          {children}
        </svg>
        <p className="rounded-[var(--radius-option)] bg-[var(--muted)] px-3 py-2 text-sm text-[var(--muted-foreground)]">
          <span className="sr-only">{UI_TRANSLATION_EN.charts.summaryLabel}: </span>
          {summary}
        </p>
        {table === undefined ? null : (
          <div
            role="group"
            aria-label={UI_TRANSLATION_EN.charts.tableCaption}
            className="text-sm text-[var(--muted-foreground)]"
          >
            {table}
          </div>
        )}
      </figure>
    </Card>
  );
}
