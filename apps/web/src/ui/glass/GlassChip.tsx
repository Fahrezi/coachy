import type { ReactElement, ReactNode } from 'react';

export type GlassChipTone = 'neutral' | 'info' | 'warn' | 'danger' | 'success';

const TONE_GLYPH: Record<GlassChipTone, string> = {
  neutral: '•',
  info: 'ℹ',
  warn: '!',
  danger: '✕',
  success: '✓',
};

const TONE_CLASS: Record<GlassChipTone, string> = {
  neutral: 'border-[var(--glass-border)] text-[var(--glass-text)]',
  info: 'border-[var(--glass-border)] text-[var(--glass-primary-strong)]',
  warn: 'border-amber-400 text-amber-800 dark:text-amber-300',
  danger: 'border-red-500 text-red-700 dark:text-red-300',
  success: 'border-green-600 text-green-700 dark:text-green-300',
};

export interface GlassChipProps {
  readonly children: ReactNode;
  readonly tone?: GlassChipTone;
  readonly className?: string;
}

/** A status pill. Each tone also carries a glyph so status is never encoded by color alone. */
export function GlassChip({ children, tone = 'neutral', className }: GlassChipProps): ReactElement {
  return (
    <span
      data-tone={tone}
      className={[
        'inline-flex min-h-7 items-center gap-1 rounded-full border bg-[var(--glass-surface)] px-2 text-xs font-medium',
        TONE_CLASS[tone],
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span aria-hidden="true">{TONE_GLYPH[tone]}</span>
      <span>{children}</span>
    </span>
  );
}
