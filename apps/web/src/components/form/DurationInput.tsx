import type { ReactElement } from 'react';

import { cn } from '../../lib/utils';
import { UI_TRANSLATION_EN } from '../../ui/translation';
import { Card } from '../ui/card';
import { Input } from '../ui/input';
import type { DurationParts } from './duration';

export interface DurationInputProps {
  readonly idPrefix: string;
  readonly value: DurationParts;
  readonly onChange: (next: DurationParts) => void;
  /** Accessible base name, e.g. "Target time". Each part is named "<base> hours". */
  readonly ariaLabel: string;
  readonly disabled?: boolean;
  readonly error?: boolean;
  readonly describedBy?: string;
  readonly variant?: 'card' | 'compact';
  readonly className?: string;
}

const COLON_CLASS =
  'pb-0 text-center text-2xl font-extrabold leading-none text-[var(--color-text-muted)]';

/** Separate hours : minutes : seconds numeric fields, as a white card or a compact row. */
export function DurationInput({
  idPrefix,
  value,
  onChange,
  ariaLabel,
  disabled = false,
  error = false,
  describedBy,
  variant = 'card',
  className,
}: DurationInputProps): ReactElement {
  const labels = UI_TRANSLATION_EN.common.duration;
  const isCard = variant === 'card';

  const update = (part: keyof DurationParts, next: string): void => {
    onChange({ ...value, [part]: next.replace(/\D/g, '') });
  };

  const fieldClass = cn(
    'min-w-0 px-1 text-center tabular-nums',
    isCard ? 'h-14 bg-transparent text-3xl font-extrabold' : 'h-14 text-xl font-bold',
  );

  const parts: readonly {
    readonly key: keyof DurationParts;
    readonly label: string;
    readonly placeholder: string;
    readonly maxLength: number;
  }[] = [
    { key: 'hours', label: labels.hours, placeholder: '00', maxLength: 3 },
    { key: 'minutes', label: labels.minutes, placeholder: '00', maxLength: 2 },
    { key: 'seconds', label: labels.seconds, placeholder: '00', maxLength: 2 },
  ];

  const fields = parts.map((part, index) => (
    <div key={part.key} className="contents">
      <Input
        id={`${idPrefix}-${part.key}`}
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        maxLength={part.maxLength}
        placeholder={part.placeholder}
        disabled={disabled}
        value={value[part.key]}
        aria-label={`${ariaLabel} ${part.label}`}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        onChange={(event) => update(part.key, event.target.value)}
        className={fieldClass}
      />
      {index < parts.length - 1 ? (
        <span aria-hidden="true" className={COLON_CLASS}>
          :
        </span>
      ) : null}
    </div>
  ));

  if (isCard) {
    return (
      <Card
        role="group"
        aria-label={ariaLabel}
        aria-describedby={describedBy}
        className={cn(
          'grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1 p-3',
          className,
        )}
      >
        {fields}
      </Card>
    );
  }

  return (
    <div
      role="group"
      aria-label={ariaLabel}
      aria-describedby={describedBy}
      className={cn(
        'grid w-full grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1',
        className,
      )}
    >
      {fields}
    </div>
  );
}
