import * as ProgressPrimitive from '@radix-ui/react-progress';
import type { ComponentPropsWithoutRef, ElementRef } from 'react';
import { forwardRef } from 'react';

import { cn } from '../../lib/utils';

const Progress = forwardRef<
  ElementRef<typeof ProgressPrimitive.Root>,
  ComponentPropsWithoutRef<typeof ProgressPrimitive.Root>
>(function Progress({ className, value, ...props }, ref) {
  const bounded = Math.min(100, Math.max(0, value ?? 0));

  return (
    <ProgressPrimitive.Root
      ref={ref}
      data-slot="progress"
      value={bounded}
      className={cn(
        'relative h-2 w-full overflow-hidden rounded-full bg-[var(--muted)]',
        className,
      )}
      {...props}
    >
      <ProgressPrimitive.Indicator
        data-slot="progress-indicator"
        className="h-full w-full bg-[var(--primary-strong)]"
        style={{ transform: `translateX(-${String(100 - bounded)}%)` }}
      />
    </ProgressPrimitive.Root>
  );
});

export { Progress };
