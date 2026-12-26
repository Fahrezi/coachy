import type { KeyboardEvent, ReactElement } from 'react';

export interface GlassSegmentedOption {
  readonly value: string;
  readonly label: string;
}

export interface GlassSegmentedProps {
  readonly label: string;
  readonly options: readonly GlassSegmentedOption[];
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly className?: string;
}

const NEXT_KEYS = new Set(['ArrowRight', 'ArrowDown']);
const PREV_KEYS = new Set(['ArrowLeft', 'ArrowUp']);

/** A glass segmented control with radio semantics, a roving tabindex and arrow-key selection. */
export function GlassSegmented({
  label,
  options,
  value,
  onChange,
  className,
}: GlassSegmentedProps): ReactElement {
  const hasChecked = options.some((option) => option.value === value);

  return (
    <div
      role="radiogroup"
      aria-label={label}
      className={['glass-card inline-flex flex-wrap gap-1 p-1', className]
        .filter(Boolean)
        .join(' ')}
    >
      {options.map((option, index) => {
        const checked = option.value === value;

        const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>): void => {
          if (!NEXT_KEYS.has(event.key) && !PREV_KEYS.has(event.key)) return;
          event.preventDefault();
          const step = NEXT_KEYS.has(event.key) ? 1 : -1;
          const next = options[(index + step + options.length) % options.length];
          if (next !== undefined) onChange(next.value);
        };

        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked || (!hasChecked && index === 0) ? 0 : -1}
            onClick={() => onChange(option.value)}
            onKeyDown={handleKeyDown}
            className={[
              'inline-flex min-h-11 items-center justify-center rounded-md px-3 text-sm font-medium',
              'focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-current',
              checked
                ? 'bg-[var(--glass-primary)] text-[var(--glass-on-primary)]'
                : 'text-[var(--glass-text)]',
            ].join(' ')}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
