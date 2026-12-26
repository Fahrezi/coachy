import type { ReactElement } from 'react';

/**
 * One row of single-choice buttons with a visible legend (Review §4: labels, 44 px, keyboard).
 *
 * Shared by the run review (felt strength, RPE, completion, leg soreness, tank, sleep quality) and
 * by the strength review in F04, so nothing here knows about a run: the caller supplies the
 * legend, the options and the translated labels.
 *
 * The state is carried by `aria-pressed` plus the visible text of the button, never by colour
 * alone. The controls are native buttons, so they are keyboard operable and announce their own
 * state; `value === null` means nothing is selected (Review §1.6: no preselected rating).
 */
export interface ScaleOption<T extends string | number> {
  /** The value this button selects. */
  readonly value: T;
  /** The visible label of the button (always text, never an icon only). */
  readonly label: string;
  /** An optional second line, e.g. the descriptor of an RPE value. */
  readonly description?: string;
}

export interface ScaleRowProps<T extends string | number> {
  /** The visible group label (from the translation file). */
  readonly legend: string;
  readonly options: readonly ScaleOption<T>[];
  /** The selected value, or `null` when nothing has been picked yet. */
  readonly value: T | null;
  readonly onChange: (value: T) => void;
  /** An optional hint line under the legend. */
  readonly hint?: string;
  /** The id of the hint element, so its text is announced with the group. */
  readonly hintId?: string;
  readonly disabled?: boolean;
}

export function ScaleRow<T extends string | number>({
  legend,
  options,
  value,
  onChange,
  hint,
  hintId,
  disabled = false,
}: ScaleRowProps<T>): ReactElement {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-base font-medium text-[var(--foreground)]">{legend}</legend>
      {hint === undefined ? null : (
        <p id={hintId} className="text-sm text-[var(--muted-foreground)]">
          {hint}
        </p>
      )}
      <div className="flex flex-wrap gap-2" aria-describedby={hintId}>
        {options.map((option) => (
          <button
            key={String(option.value)}
            type="button"
            aria-pressed={value === option.value}
            aria-describedby={hintId}
            disabled={disabled}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 px-3 py-2 text-base aria-pressed:border-[var(--primary-strong)] aria-pressed:font-semibold"
            onClick={() => {
              onChange(option.value);
            }}
          >
            <span>{option.label}</span>
            {option.description === undefined ? null : (
              <>
                {/* The space keeps the accessible name readable: "4 Strong", not "4Strong". */}{' '}
                <span className="text-sm text-[var(--muted-foreground)]">{option.description}</span>
              </>
            )}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
