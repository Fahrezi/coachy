import { cloneElement, isValidElement } from 'react';
import type { ReactElement, ReactNode } from 'react';

import { Label } from '../../components/ui/label';

type FieldControlProps = {
  id?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
};

export interface GlassFieldProps {
  readonly id: string;
  readonly label: string;
  readonly hint?: string;
  readonly error?: string;
  readonly children: ReactNode;
}

/**
 * Legacy labelled field bridge over the shadcn `Label`. One control child is expected: it receives
 * the `id` and, when present, `aria-describedby`/`aria-invalid` so the label, hint and error are
 * announced together.
 */
export function GlassField({ id, label, hint, error, children }: GlassFieldProps): ReactElement {
  const describedBy = [
    hint === undefined ? null : `${id}-hint`,
    error === undefined ? null : `${id}-error`,
  ]
    .filter((value): value is string => value !== null)
    .join(' ');

  const control = isValidElement<FieldControlProps>(children)
    ? cloneElement(children, {
        id,
        'aria-describedby': describedBy === '' ? undefined : describedBy,
        'aria-invalid': error === undefined ? undefined : true,
      })
    : children;

  return (
    <div className="flex flex-col gap-1">
      <Label htmlFor={id} className="text-[var(--foreground)]">
        {label}
      </Label>
      {control}
      {hint === undefined ? null : (
        <p id={`${id}-hint`} className="text-xs text-[var(--muted-foreground)]">
          {hint}
        </p>
      )}
      {error === undefined ? null : (
        <p
          id={`${id}-error`}
          role="alert"
          className="text-sm font-medium text-[var(--primary-strong)]"
        >
          {error}
        </p>
      )}
    </div>
  );
}
