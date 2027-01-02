import { Input } from '../../components/ui/input';
import { Button } from '../../components/ui/button';
import { Card } from '../../components/ui/card';
import { useId, type ReactElement } from 'react';

import {
  BODY_AREAS,
  EXTRA_SETS_POSSIBLE_VALUES,
  REPS_IN_RESERVE_VALUES,
  REVIEW_TRANSLATION_EN,
  STRENGTH_DIFFICULTY_VALUES,
  STRENGTH_FORM_VALUES,
  bodyAreaSchema,
  strengthSkipReasonSchema,
  type BodyArea,
  type StrengthDifficulty,
  type StrengthForm,
} from '@coach/shared';

import { ScaleRow } from '../components/ScaleRow';
import { REVIEW_UI_EN, formatReviewUi } from '../translation';
import {
  addSet,
  canRecordEffort,
  isSetConfirmable,
  markExerciseSkipped,
  removeSet,
  skipExercise,
  toggleSetDone,
  type StrengthExerciseForm,
  type StrengthSetForm,
  type StrengthSkipReason,
} from './sessionForm';
import { findTemplateExercise, type StrengthTemplateExercise } from './templates';

/**
 * One exercise of the 7C strength session: its sets, its skip control and its effort answers
 * (Review §3.1/§3.2, REQ-F03-3 … REQ-F03-8).
 *
 * Presentational: the parent owns the form state, the draft autosave and the save gate; this card
 * only renders the exercise and reports the next exercise state. Every control is a native
 * button or input with a visible text label from `REVIEW_UI_EN` (`aria-pressed` for the set
 * confirm toggles and the skip reasons, so no state is carried by colour), at least 44 px tall,
 * and keyboard operable.
 *
 * A skipped exercise hides its sets and its effort block (REQ-F03-5); its values stay in the
 * form, so un-skipping restores exactly what was there. The two quick effort answers are
 * **disabled until a set is confirmed**, with the reason said out loud (REQ-F03-6).
 */
export interface ExerciseCardProps {
  readonly exercise: StrengthExerciseForm;
  readonly onChange: (next: StrengthExerciseForm) => void;
}

/** The skip reasons, in the shared enum's order (`pain`, `no_equipment`, `time`, `tired`, `other`). */
const SKIP_REASONS: readonly StrengthSkipReason[] = strengthSkipReasonSchema.options.slice();

/** The "or more" option of each effort scale: the last value of the list means the cap. */
const LAST_REPS_IN_RESERVE = REPS_IN_RESERVE_VALUES[REPS_IN_RESERVE_VALUES.length - 1];
const LAST_EXTRA_SETS = EXTRA_SETS_POSSIBLE_VALUES[EXTRA_SETS_POSSIBLE_VALUES.length - 1];

const REPS_IN_RESERVE_OPTIONS = REPS_IN_RESERVE_VALUES.map((value) => ({
  value,
  label:
    value === LAST_REPS_IN_RESERVE
      ? REVIEW_UI_EN.strengthSession.repsInReserveOrMore
      : String(value),
}));

const EXTRA_SETS_OPTIONS = EXTRA_SETS_POSSIBLE_VALUES.map((value) => ({
  value,
  label: value === LAST_EXTRA_SETS ? REVIEW_UI_EN.strengthSession.extraSetsOrMore : String(value),
}));

const FORM_OPTIONS = STRENGTH_FORM_VALUES.map((value) => ({
  value,
  label: REVIEW_TRANSLATION_EN.strengthForm[value],
}));

const DIFFICULTY_OPTIONS = STRENGTH_DIFFICULTY_VALUES.map((value) => ({
  value,
  label: REVIEW_TRANSLATION_EN.strengthDifficulty[value],
}));

const BUTTON_CLASS =
  'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] min-h-11 px-3 py-2 text-base aria-pressed:border-[var(--primary-strong)] aria-pressed:font-semibold';
const INPUT_CLASS =
  'min-h-11 w-full rounded-md border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-base text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] aria-invalid:border-[var(--destructive)] min-h-11 w-24 px-2 py-1 text-base';

export function ExerciseCard({ exercise, onChange }: ExerciseCardProps): ReactElement {
  const repsHintId = useId();
  const extraSetsHintId = useId();
  const planned = findTemplateExercise(exercise.exerciseId);
  const effortAllowed = canRecordEffort(exercise);
  const reasonLabel = exercise.skipReason === null ? null : skipReasonLabel(exercise.skipReason);

  function change(patch: Partial<StrengthExerciseForm>): void {
    onChange({ ...exercise, ...patch });
  }

  function editSet(setNo: number, patch: Partial<StrengthSetForm>): void {
    change({
      sets: exercise.sets.map((set) => {
        if (set.setNo !== setNo) {
          return set;
        }

        const next = { ...set, ...patch };

        // A confirmed set whose reps or weight became unusable is no longer confirmed: a `done`
        // set can only ever carry values inside the shared bounds (REQ-F03-4).
        return isSetConfirmable(next) ? next : { ...next, done: false };
      }),
    });
  }

  function confirmSet(set: StrengthSetForm): void {
    const next = toggleSetDone(set);

    // A refusal returns the very same object: nothing changed and the hint is already visible.
    if (next === set) {
      return;
    }

    change({ sets: exercise.sets.map((row) => (row.setNo === next.setNo ? next : row)) });
  }

  /** The "Skip exercise" control: marks the exercise skipped, or un-skips it again. */
  function toggleSkipped(): void {
    onChange(exercise.skipped ? skipExercise(exercise, null) : markExerciseSkipped(exercise));
  }

  /** One of the five reason chips: the pressed one un-skips, another one re-reasons. */
  function toggleSkip(reason: StrengthSkipReason): void {
    const isCurrent = exercise.skipped && exercise.skipReason === reason;

    onChange(skipExercise(exercise, isCurrent ? null : reason));
  }

  return (
    <Card asChild>
      <section className="flex flex-col gap-3 p-4 text-[var(--foreground)]">
        <h3 className="text-lg font-semibold">{exercise.name}</h3>
        {planned === null ? null : (
          <p className="text-sm text-[var(--muted-foreground)]">{plannedLine(planned)}</p>
        )}

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            aria-pressed={exercise.skipped}
            className={BUTTON_CLASS}
            onClick={toggleSkipped}
          >
            {REVIEW_UI_EN.strengthSession.skipExercise}
          </Button>
        </div>

        {exercise.skipped ? (
          <div className="flex flex-col gap-2">
            <p className="text-base text-[var(--muted-foreground)]">
              {reasonLabel === null
                ? REVIEW_UI_EN.strengthSession.skippedNoReason
                : formatReviewUi(REVIEW_UI_EN.strengthSession.skippedNotice, {
                    reason: reasonLabel,
                  })}
            </p>
            <fieldset className="flex flex-col gap-2">
              <legend className="text-base font-medium text-[var(--foreground)]">
                {REVIEW_UI_EN.strengthSession.skipReasonsLegend}
              </legend>
              <div className="flex flex-wrap gap-2">
                {SKIP_REASONS.map((reason) => (
                  <Button
                    key={reason}
                    type="button"
                    aria-pressed={exercise.skipReason === reason}
                    className={BUTTON_CLASS}
                    onClick={() => {
                      toggleSkip(reason);
                    }}
                  >
                    {skipReasonLabel(reason)}
                  </Button>
                ))}
              </div>
            </fieldset>
            <div className="flex flex-wrap gap-2">
              <Button type="button" className={BUTTON_CLASS} onClick={toggleSkipped}>
                {REVIEW_UI_EN.strengthSession.unskip}
              </Button>
            </div>
          </div>
        ) : (
          <>
            <ul className="flex flex-col gap-2">
              {exercise.sets.map((set) => {
                const values = { set: String(set.setNo) };

                return (
                  <li key={set.setNo} className="flex flex-wrap items-end gap-2">
                    <span className="text-base text-[var(--foreground)]">
                      {formatReviewUi(REVIEW_UI_EN.strengthSession.setLabel, { set: values.set })}
                    </span>
                    <Input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      max={100}
                      aria-label={formatReviewUi(REVIEW_UI_EN.strengthSession.repsLabel, values)}
                      className={INPUT_CLASS}
                      value={set.reps === null ? '' : String(set.reps)}
                      onChange={(event) => {
                        editSet(set.setNo, { reps: parseNumberInput(event.target.value) });
                      }}
                    />
                    <Input
                      type="number"
                      inputMode="decimal"
                      min={0}
                      max={500}
                      aria-label={formatReviewUi(REVIEW_UI_EN.strengthSession.weightLabel, values)}
                      className={INPUT_CLASS}
                      value={set.weightKg === null ? '' : String(set.weightKg)}
                      onChange={(event) => {
                        editSet(set.setNo, { weightKg: parseNumberInput(event.target.value) });
                      }}
                    />
                    <Button
                      type="button"
                      aria-pressed={set.done}
                      aria-label={formatReviewUi(REVIEW_UI_EN.strengthSession.confirmSet, values)}
                      className={BUTTON_CLASS}
                      onClick={() => {
                        confirmSet(set);
                      }}
                    >
                      {set.done
                        ? REVIEW_UI_EN.strengthSession.confirmed
                        : REVIEW_UI_EN.strengthSession.confirm}
                    </Button>
                    <Button
                      type="button"
                      aria-label={formatReviewUi(REVIEW_UI_EN.strengthSession.removeSet, values)}
                      disabled={exercise.sets.length <= 1}
                      className={BUTTON_CLASS}
                      onClick={() => {
                        change({ sets: removeSet(exercise.sets, set.setNo) });
                      }}
                    >
                      {REVIEW_UI_EN.strengthSession.remove}
                    </Button>
                  </li>
                );
              })}
            </ul>

            <p className="text-sm text-[var(--muted-foreground)]">
              {REVIEW_UI_EN.strengthSession.setBlockedHint}
            </p>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                className={BUTTON_CLASS}
                onClick={() => {
                  change({ sets: addSet(exercise.sets) });
                }}
              >
                {REVIEW_UI_EN.strengthSession.addSet}
              </Button>
            </div>

            <fieldset className="flex flex-col gap-3">
              <legend className="text-base font-medium text-[var(--foreground)]">
                {REVIEW_UI_EN.strengthSession.effortLegend}
              </legend>
              <ScaleRow
                legend={REVIEW_UI_EN.strengthSession.repsInReserveLegend}
                hint={
                  effortAllowed
                    ? REVIEW_UI_EN.strengthSession.repsInReserveHint
                    : REVIEW_UI_EN.strengthSession.effortDisabledHint
                }
                options={REPS_IN_RESERVE_OPTIONS}
                value={exercise.repsInReserve}
                disabled={!effortAllowed}
                hintId={repsHintId}
                onChange={(repsInReserve: number) => {
                  change({ repsInReserve });
                }}
              />
              <ScaleRow
                legend={REVIEW_UI_EN.strengthSession.extraSetsLegend}
                hint={
                  effortAllowed
                    ? REVIEW_UI_EN.strengthSession.extraSetsHint
                    : REVIEW_UI_EN.strengthSession.effortDisabledHint
                }
                options={EXTRA_SETS_OPTIONS}
                value={exercise.extraSetsPossible}
                disabled={!effortAllowed}
                hintId={extraSetsHintId}
                onChange={(extraSetsPossible: number) => {
                  change({ extraSetsPossible });
                }}
              />
              <ScaleRow
                legend={REVIEW_UI_EN.strengthSession.formLegend}
                options={FORM_OPTIONS}
                value={exercise.form}
                onChange={(form: StrengthForm) => {
                  change({ form });
                }}
              />
              <ScaleRow
                legend={REVIEW_UI_EN.strengthSession.difficultyLegend}
                options={DIFFICULTY_OPTIONS}
                value={exercise.difficulty}
                onChange={(difficulty: StrengthDifficulty) => {
                  change({ difficulty });
                }}
              />

              <fieldset className="flex flex-col gap-2">
                <legend className="text-base font-medium text-[var(--foreground)]">
                  {REVIEW_UI_EN.strengthSession.jointLegend}
                </legend>
                <label className="flex flex-col gap-1 text-sm text-[var(--muted-foreground)]">
                  <span>{REVIEW_UI_EN.painBlock.area}</span>
                  <select
                    aria-label={REVIEW_UI_EN.painBlock.area}
                    className={INPUT_CLASS}
                    value={exercise.jointDiscomfort.area ?? ''}
                    onChange={(event) => {
                      change({
                        jointDiscomfort: {
                          ...exercise.jointDiscomfort,
                          area: parseBodyArea(event.target.value),
                        },
                      });
                    }}
                  >
                    <option value="">{REVIEW_UI_EN.painBlock.notAnswered}</option>
                    {BODY_AREAS.map((area) => (
                      <option key={area} value={area}>
                        {REVIEW_TRANSLATION_EN.bodyAreas[area]}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1 text-sm text-[var(--muted-foreground)]">
                  <span>{REVIEW_UI_EN.strengthSession.jointSeverity}</span>
                  <Input
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={10}
                    aria-label={REVIEW_UI_EN.strengthSession.jointSeverity}
                    className={INPUT_CLASS}
                    value={
                      exercise.jointDiscomfort.severity === null ||
                      !Number.isFinite(exercise.jointDiscomfort.severity)
                        ? ''
                        : String(exercise.jointDiscomfort.severity)
                    }
                    onChange={(event) => {
                      change({
                        jointDiscomfort: {
                          ...exercise.jointDiscomfort,
                          severity: parseNumberInput(event.target.value),
                        },
                      });
                    }}
                  />
                </label>
              </fieldset>
            </fieldset>
          </>
        )}
      </section>
    </Card>
  );
}

/** The planned values of an exercise as visible text (REQ-F03-3): `planned 3 x 8` (+ ` @ W kg`). */
function plannedLine(planned: StrengthTemplateExercise): string {
  if (planned.plannedWeightKg === null) {
    return formatReviewUi(REVIEW_UI_EN.strengthSession.plannedSet, {
      sets: String(planned.plannedSets),
      reps: String(planned.plannedReps),
    });
  }

  return formatReviewUi(REVIEW_UI_EN.strengthSession.plannedSetWithWeight, {
    sets: String(planned.plannedSets),
    reps: String(planned.plannedReps),
    weight: String(planned.plannedWeightKg),
  });
}

/** The visible label of one skip reason (from the chrome file, keyed by the shared id). */
function skipReasonLabel(reason: StrengthSkipReason): string {
  return REVIEW_UI_EN.strengthSession.skipReasons[reason];
}

/**
 * An input's text as the form's number: empty is `null` (unanswered, never zero), anything else
 * is its numeric reading — a non-numeric text becomes `NaN`, which every validity check refuses.
 */
function parseNumberInput(text: string): number | null {
  const trimmed = text.trim();

  return trimmed === '' ? null : Number(trimmed);
}

/** A select's value as a body area, or `null` for the "not answered" option. */
function parseBodyArea(value: string): BodyArea | null {
  return bodyAreaSchema.safeParse(value).data ?? null;
}
