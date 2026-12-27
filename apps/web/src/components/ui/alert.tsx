import { cva, type VariantProps } from 'class-variance-authority';
import type { HTMLAttributes } from 'react';

import { cn } from '../../lib/utils';

const alertVariants = cva(
  'relative flex w-full items-start gap-2 rounded-md border px-3 py-2 text-sm',
  {
    variants: {
      variant: {
        default: 'border-[var(--border)] bg-[var(--card)] text-[var(--foreground)]',
        warning:
          'border-[var(--warning-border)] bg-[var(--warning-surface)] text-[var(--warning)]',
        destructive:
          'border-[var(--danger-border)] bg-[var(--danger-surface)] text-[var(--danger)]',
        success:
          'border-[var(--success-border)] bg-[var(--success-surface)] text-[var(--success)]',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export interface AlertProps
  extends HTMLAttributes<HTMLDivElement>, VariantProps<typeof alertVariants> {}

export function Alert({ className, variant, ...props }: AlertProps): React.ReactElement {
  return (
    <div
      data-slot="alert"
      role="alert"
      className={cn(alertVariants({ variant }), className)}
      {...props}
    />
  );
}

export function AlertTitle({ className, ...props }: HTMLAttributes<HTMLParagraphElement>): React.ReactElement {
  return <p data-slot="alert-title" className={cn('font-semibold', className)} {...props} />;
}

export function AlertDescription({
  className,
  ...props
}: HTMLAttributes<HTMLDivElement>): React.ReactElement {
  return <div data-slot="alert-description" className={cn('text-sm', className)} {...props} />;
}

export { alertVariants };
