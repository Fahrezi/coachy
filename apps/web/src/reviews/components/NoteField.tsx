import { useId, type ReactElement } from 'react';

import { stripControlChars } from '@coach/shared';

import { REVIEW_UI_EN, formatReviewUi } from '../translation';

/**
 * The shared note field (Review §2.1/§3.3: free text, max 200 characters, untrusted).
 *
 * The value is never truncated behind the user's back: control characters are stripped as they
 * type (invisible transport noise, `stripControlChars`) and a value over `max` is flagged with
 * `aria-invalid` plus a visible sentence, so the review gate and `safeTextSchema` can refuse it
 * instead of the field silently eating characters. The text is rendered as text and never as
 * markup, and every label comes from the translation file.
 */
export interface NoteFieldProps {
  readonly value: string;
  readonly onChange: (value: string) => void;
  /** Longest accepted note; the schema bound of Review §2.1. */
  readonly max?: number;
}

export function NoteField({ value, onChange, max = 200 }: NoteFieldProps): ReactElement {
  const inputId = useId();
  const hintId = useId();
  const overLimit = value.length > max;
  const counter = formatReviewUi(REVIEW_UI_EN.note.counter, {
    count: String(value.length),
    max: String(max),
  });
  const overLimitMessage = formatReviewUi(REVIEW_UI_EN.note.overLimit, { max: String(max) });

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={inputId} className="text-base font-medium text-[var(--foreground)]">
        {REVIEW_UI_EN.note.label}
      </label>
      <textarea
        id={inputId}
        value={value}
        rows={3}
        aria-invalid={overLimit}
        aria-describedby={hintId}
        className="min-h-11 w-full rounded-md border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-base text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] aria-invalid:border-[var(--destructive)] min-h-11 w-full p-2 text-base"
        onChange={(event) => {
          onChange(stripControlChars(event.target.value));
        }}
      />
      <p id={hintId} className="text-sm text-[var(--muted-foreground)]">
        {formatReviewUi(REVIEW_UI_EN.note.hint, { max: String(max) })}, {counter}
        {overLimit ? `, ${overLimitMessage}` : ''}
      </p>
    </div>
  );
}
