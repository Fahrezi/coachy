import type { ButtonHTMLAttributes, ReactElement } from 'react';

export type GlassButtonVariant = 'primary' | 'secondary' | 'ghost';

const VARIANT_CLASS: Record<GlassButtonVariant, string> = {
  primary: 'bg-[var(--glass-primary)] text-[var(--glass-on-primary)] hover:opacity-90',
  secondary:
    'border border-[var(--glass-border)] bg-[var(--glass-surface)] text-[var(--glass-text)] hover:bg-[var(--glass-background)]',
  ghost: 'bg-transparent text-[var(--glass-text)] hover:bg-[var(--glass-surface-glass)]',
};

export interface GlassButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  readonly variant?: GlassButtonVariant;
  readonly className?: string;
}

/**
 * A native 44 px glass button. It stays a real `<button type="button">` so Enter and Space
 * activate it with no extra key handling.
 */
export function GlassButton({
  variant = 'primary',
  type = 'button',
  className,
  ...rest
}: GlassButtonProps): ReactElement {
  return (
    <button
      type={type}
      className={[
        'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-medium',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current',
        'disabled:pointer-events-none disabled:opacity-50',
        VARIANT_CLASS[variant],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...rest}
    />
  );
}
