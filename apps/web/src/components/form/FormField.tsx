import type { ReactElement, ReactNode } from 'react';

import { cn } from '../../lib/utils';
import { UI_TRANSLATION_EN } from '../../ui/translation';
import { Label } from '../ui/label';

export interface FormFieldProps {
  readonly id: string;
  readonly label: string;
  readonly htmlFor?: string;
  readonly optional?: boolean;
  readonly hint?: string;
  readonly error?: string | null;
  readonly children: ReactNode;
  readonly className?: string;
}

/** Label, optional marker, control, hint and field error with a 10px gap below the label. */
export function FormField({
  id,
  label,
  htmlFor,
  optional = false,
  hint,
  error,
  children,
  className,
}: FormFieldProps): ReactElement {
  const labelContent = (
    <>
      {label}
      {optional ? (
        <span className="font-medium text-[var(--color-text-muted)]">
          {' '}
          {UI_TRANSLATION_EN.common.optionalMarker}
        </span>
      ) : null}
    </>
  );

  return (
    <div className={cn('flex flex-col gap-[var(--form-label-gap)]', className)}>
      {htmlFor === undefined ? (
        <span
          id={`${id}-label`}
          className="text-[length:var(--font-size-label)] font-bold leading-none text-[var(--color-text)]"
        >
          {labelContent}
        </span>
      ) : (
        <Label htmlFor={htmlFor}>{labelContent}</Label>
      )}
      {children}
      {hint === undefined ? null : (
        <p
          id={`${id}-hint`}
          className="text-[length:var(--font-size-hint)] leading-snug text-[var(--color-text-muted)]"
        >
          {hint}
        </p>
      )}
      {error === undefined || error === null || error === '' ? null : (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-[length:var(--font-size-hint)] font-semibold leading-snug text-[var(--color-error)]"
        >
          {error}
        </p>
      )}
    </div>
  );
}
