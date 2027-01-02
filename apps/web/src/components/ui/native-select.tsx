import { ChevronDown } from 'lucide-react';
import { forwardRef, type SelectHTMLAttributes } from 'react';

import { cn } from '../../lib/utils';

export interface NativeSelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  readonly wrapperClassName?: string;
}

/** Native select with custom inset chevron and consistent form field styling. */
export const NativeSelect = forwardRef<HTMLSelectElement, NativeSelectProps>(
  function NativeSelect({ className, wrapperClassName, children, ...props }, ref) {
    return (
      <div className={cn('relative w-full', wrapperClassName)}>
        <select
          ref={ref}
          data-slot="native-select"
          className={cn(
            'min-h-11 h-14 w-full appearance-none rounded-[var(--radius-field)] border border-[var(--color-field-border)] bg-[var(--card)] px-4 pr-11',
            'text-[length:var(--font-size-body)] text-[var(--color-text)]',
            'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
            'aria-invalid:border-[var(--color-error)] disabled:cursor-not-allowed disabled:opacity-50',
            className,
          )}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          aria-hidden="true"
          className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]"
        />
      </div>
    );
  },
);
