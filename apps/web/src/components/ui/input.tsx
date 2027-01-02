import { forwardRef, type InputHTMLAttributes } from 'react';

import { cn } from '../../lib/utils';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, type = 'text', ...props }, ref) {
    return (
      <input
        ref={ref}
        data-slot="input"
        type={type}
        className={cn(
          'min-h-11 h-14 w-full rounded-[var(--radius-field)] border border-[var(--color-field-border)] bg-[var(--card)] px-4 py-2',
          'text-[length:var(--font-size-body)] text-[var(--color-text)] placeholder:text-[var(--color-text-muted)]',
          'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
          'aria-invalid:border-[var(--color-error)] disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
        {...props}
      />
    );
  },
);
