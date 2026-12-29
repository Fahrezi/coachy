import type { ReactElement } from 'react';

import { Button } from '../components/ui/button';
import { UI_TRANSLATION_EN } from './translation';

/**
 * The shared loading / error / empty state primitives (REQ-F01-8).
 *
 * Every string defaults to the Phase 9 translation file, every value is rendered as React text
 * (no markup, no raw error text), every control is at least 44 px tall and every surface uses
 * the semantic design tokens (dark mode follows `[data-theme='dark']` tokens, no `dark:` pairs).
 */
export interface LoadingLineProps {
  readonly text?: string;
}

export function LoadingLine({
  text = UI_TRANSLATION_EN.states.loading,
}: LoadingLineProps = {}): ReactElement {
  return (
    <p role="status" className="text-base text-[var(--muted-foreground)]">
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
      <p role="alert" className="text-base text-[var(--warning)]">
        {text}
      </p>
      <Button variant="secondary" onClick={onRetry}>
        {retryLabel}
      </Button>
    </div>
  );
}

export interface EmptyLineProps {
  readonly text?: string;
}

export function EmptyLine({
  text = UI_TRANSLATION_EN.states.empty,
}: EmptyLineProps = {}): ReactElement {
  return <p className="text-base text-[var(--muted-foreground)]">{text}</p>;
}
