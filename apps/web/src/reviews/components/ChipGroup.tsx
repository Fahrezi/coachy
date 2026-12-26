import { useId, useState, type ReactElement } from 'react';

import { CHALLENGE_LIMIT, toggleChallenge } from '../run/runForm';

/**
 * A multi-select chip group with a hard cap (Review §2.1/§3.3: challenge chips, max 4).
 *
 * Shared by the run review and the strength review in F04: it knows nothing about challenge ids
 * beyond "a string id with a translated label". The cap is enforced in the UI (REQ-F02-3/AC-F02-5):
 * once `max` chips are selected an unselected chip is announced as unavailable
 * (`aria-disabled`) and a click on it changes nothing — the refusal is said out loud in a
 * `role="status"` line instead of a silent no-op. Selected chips always toggle off.
 *
 * Every chip carries `aria-pressed` and its visible label, so the state is never colour-only and
 * the control is keyboard operable (native buttons, 44 px targets).
 */
export interface ChipOption<T extends string> {
  readonly id: T;
  /** The visible label (from `REVIEW_TRANSLATION_EN`, never a second copy). */
  readonly label: string;
}

export interface ChipGroupProps<T extends string> {
  /** The visible group label. */
  readonly legend: string;
  readonly options: readonly ChipOption<T>[];
  readonly selected: readonly T[];
  readonly onChange: (next: readonly T[]) => void;
  /** Most selectable chips; the run and strength challenge lists cap at 4. */
  readonly max?: number;
  /** The translated "pick up to N" sentence, announced when a chip is refused. */
  readonly limitMessage: string;
  readonly hint?: string;
  readonly hintId?: string;
}

export function ChipGroup<T extends string>({
  legend,
  options,
  selected,
  onChange,
  max = CHALLENGE_LIMIT,
  limitMessage,
  hint,
  hintId,
}: ChipGroupProps<T>): ReactElement {
  const [refused, setRefused] = useState<T | null>(null);
  const statusId = useId();
  const atLimit = selected.length >= max;

  function select(id: T): void {
    const next = toggleChallenge(selected, id, max);

    // A refusal returns the very same array, so nothing is re-rendered and the reason is said out
    // loud instead of looking like a dead button.
    if (next === selected && !selected.includes(id)) {
      setRefused(id);
      return;
    }

    setRefused(null);
    onChange(next);
  }

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="text-base font-medium text-[var(--foreground)]">{legend}</legend>
      {hint === undefined ? null : (
        <p id={hintId} className="text-sm text-[var(--muted-foreground)]">
          {hint}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        {options.map((option) => {
          const isSelected = selected.includes(option.id);

          return (
            <button
              key={option.id}
              type="button"
              aria-pressed={isSelected}
              aria-disabled={!isSelected && atLimit}
              aria-describedby={hintId}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] min-h-11 px-3 py-2 text-base aria-pressed:border-[var(--primary-strong)] aria-pressed:font-semibold"
              onClick={() => {
                select(option.id);
              }}
            >
              {option.label}
            </button>
          );
        })}
      </div>
      <p
        id={statusId}
        role="status"
        aria-live="polite"
        className="text-sm text-[var(--muted-foreground)]"
      >
        {refused === null ? '' : limitMessage}
      </p>
    </fieldset>
  );
}
