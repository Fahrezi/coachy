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
    <p role="status" className="text-base text-slate-700 dark:text-slate-300">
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
      <p role="alert" className="text-base text-amber-800 dark:text-amber-300">
        {text}
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="min-h-11 rounded border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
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
  return <p className="text-base text-slate-700 dark:text-slate-300">{text}</p>;
}
