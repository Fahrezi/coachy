import type { ReactElement, ReactNode } from 'react';

import { Badge } from '../../components/ui/badge';

export type GlassChipTone = 'neutral' | 'info' | 'warn' | 'danger' | 'success';

const TONE_GLYPH: Record<GlassChipTone, string> = {
  neutral: '•',
  info: 'ℹ',
  warn: '!',
  danger: '✕',
  success: '✓',
};

const TONE_CLASS: Record<GlassChipTone, string> = {
  neutral: '',
  info: 'text-[var(--foreground)]',
  warn: 'border-[var(--primary-strong)] text-[var(--primary-strong)]',
  danger: '',
  success: 'border-[var(--ring)] text-[var(--ring)]',
};

export interface GlassChipProps {
  readonly children: ReactNode;
  readonly tone?: GlassChipTone;
  readonly className?: string;
}

/** Legacy status pill bridge over the shadcn `Badge`; every tone keeps its text glyph. */
export function GlassChip({ children, tone = 'neutral', className }: GlassChipProps): ReactElement {
  const variant = tone === 'danger' ? 'destructive' : tone === 'neutral' ? 'outline' : 'outline';

  return (
    <Badge
      data-tone={tone}
      variant={variant}
      className={['min-h-7 gap-1 rounded-full px-2', TONE_CLASS[tone], className]
        .filter(Boolean)
        .join(' ')}
    >
      <span aria-hidden="true">{TONE_GLYPH[tone]}</span>
      <span>{children}</span>
    </Badge>
  );
}
