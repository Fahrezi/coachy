import type { InputHTMLAttributes, ReactElement } from 'react';

import { Input } from './ui/input';

export interface DurationInputProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'value' | 'onChange'> {
  readonly value: string;
  readonly onChange: (value: string) => void;
}

/** Finish-time / duration input as `HH:MM:SS`; avoids the clock-of-day `<input type="time">`. */
export function DurationInput({ value, onChange, ...props }: DurationInputProps): ReactElement {
  return (
    <Input
      {...props}
      type="text"
      inputMode="numeric"
      placeholder="h:mm:ss"
      autoComplete="off"
      className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] active:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
      value={value}
      onChange={(event) => { onChange(event.target.value); }}
    />
  );
}
