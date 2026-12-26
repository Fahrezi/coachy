import type { ReactElement, ReactNode } from 'react';

export interface GlassCardProps {
  readonly children: ReactNode;
  readonly title?: string;
  readonly ariaLabel?: string;
  readonly className?: string;
}

/** A glass surface card. The `glass-card` class carries the solid fallback when blur is unsupported. */
export function GlassCard({ children, title, ariaLabel, className }: GlassCardProps): ReactElement {
  return (
    <section
      aria-label={ariaLabel}
      className={['glass-card p-4', className].filter(Boolean).join(' ')}
    >
      {title === undefined ? null : <h2 className="mb-2 text-base font-semibold">{title}</h2>}
      {children}
    </section>
  );
}
