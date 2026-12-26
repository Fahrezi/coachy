import type { ReactElement } from 'react';

import { EmptyLine, ErrorLine, LoadingLine } from '../states';
import { UI_TRANSLATION_EN } from '../translation';

export type GlassStateKind = 'loading' | 'error' | 'empty';

export interface GlassStatesProps {
  readonly state: GlassStateKind;
  readonly text?: string;
  readonly onRetry?: () => void;
  readonly retryLabel?: string;
  readonly className?: string;
}

/** Glass-wrapped loading/error/empty states over the existing state primitives. */
export function GlassStates({
  state,
  text,
  onRetry,
  retryLabel,
  className,
}: GlassStatesProps): ReactElement {
  return (
    <div className={['glass-card p-4', className].filter(Boolean).join(' ')}>
      {state === 'loading' ? <LoadingLine text={text} /> : null}
      {state === 'error' ? (
        onRetry === undefined ? (
          <p role="alert" className="text-base font-medium text-[var(--glass-primary-strong)]">
            {text ?? UI_TRANSLATION_EN.states.error}
          </p>
        ) : (
          <ErrorLine onRetry={onRetry} text={text} retryLabel={retryLabel} />
        )
      ) : null}
      {state === 'empty' ? <EmptyLine text={text} /> : null}
    </div>
  );
}
