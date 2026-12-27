import type { HTMLAttributes } from 'react';

import { cn } from '../../lib/utils';

export function Skeleton({ className, ...props }: HTMLAttributes<HTMLDivElement>): React.ReactElement {
  return (
    <div
      data-slot="skeleton"
      aria-hidden="true"
      className={cn('rounded-md bg-[var(--muted)]', className)}
      {...props}
    />
  );
}
