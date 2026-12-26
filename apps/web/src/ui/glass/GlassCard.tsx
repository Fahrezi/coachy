import type { ReactElement, ReactNode } from 'react';

import { Card } from '../../components/ui/card';

export interface GlassCardProps {
  readonly children: ReactNode;
  readonly title?: string;
  readonly ariaLabel?: string;
  readonly className?: string;
}

/** Legacy card name kept as a bridge over the shadcn `Card`. */
export function GlassCard({ children, title, ariaLabel, className }: GlassCardProps): ReactElement {
  return (
    <Card asChild className={['glass-card p-4', className].filter(Boolean).join(' ')}>
      <section aria-label={ariaLabel}>
        {title === undefined ? null : <h2 className="mb-2 text-base font-semibold">{title}</h2>}
        {children}
      </section>
    </Card>
  );
}
