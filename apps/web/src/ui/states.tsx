import type { ReactElement } from 'react';

import { UI_TRANSLATION_EN } from './translation';

/**
 * The shared loading / error / empty state primitives (REQ-F01-8).
 *
 * Every string defaults to the Phase 9 translation file, every value is rendered as React text
 * (no markup, no raw error text), every control is at least 44 px tall and every class carries a
 * dark: variant so the states follow `prefers-color-scheme`.
 */
export interface LoadingLineProps {
  readonly text?: string;
}

export function LoadingLine({
  text = UI_TRANSLATION_EN.states.loading,
}: LoadingLineProps = {}): ReactElement {
  return (
    <p
      role="status"
      className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]"
    >
      {text}
    </p>
  );
}

export interface ErrorLineProps {
  readonly onRetry: () => void;
  readonly text?: string;
  readonly retryLabel?: string;
}

export function ErrorLine({
  onRetry,
  text = UI_TRANSLATION_EN.states.error,
  retryLabel = UI_TRANSLATION_EN.states.retry,
}: ErrorLineProps): ReactElement {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <p role="alert" className="text-base text-[var(--warning)] text-[var(--warning)]">
        {text}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] min-h-11 px-3 text-sm font-medium dark:border-[var(--border)] dark:bg-[var(--card)] dark:text-[var(--foreground)] dark:hover:bg-[var(--card)]"
      >
        {retryLabel}
      </button>
    </div>
  );
}

export interface EmptyLineProps {
  readonly text?: string;
}

export function EmptyLine({
  text = UI_TRANSLATION_EN.states.empty,
}: EmptyLineProps = {}): ReactElement {
  return (
    <p className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
      {text}
    </p>
  );
}
