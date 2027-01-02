import type { ReactElement } from 'react';

import { Button } from '../components/ui/button';
import { FormField } from '../components/form/FormField';
import { DurationInput } from '../components/form/DurationInput';
import { durationPartsToText } from '../components/form/duration';
import { Input } from '../components/ui/input';
import { cn } from '../lib/utils';
import type { DistancePreset, GoalErrorCode, GoalFormValues } from './goalForm';
import { GOAL_DISTANCE_PRESETS } from './goalForm';
import { UI_TRANSLATION_EN, formatUiText } from '../ui/translation';

function goalErrorText(code: GoalErrorCode): string {
  const errors = UI_TRANSLATION_EN.onboarding.goal.errors;

  switch (code) {
    case 'distance':
      return errors.distance;
    case 'time':
      return errors.time;
    case 'raceDate':
      return errors.raceDate;
    case 'bGoal':
      return errors.bGoal;
    case 'bGoalSlower':
      return errors.bGoalSlower;
    default:
      return errors.goal;
  }
}

function timeExampleFor(preset: DistancePreset): string {
  const examples = UI_TRANSLATION_EN.onboarding.goal.timeExamples;

  switch (preset) {
    case '5000':
      return examples.fiveK;
    case '10000':
      return examples.tenK;
    case '21097.5':
      return examples.half;
    case '42195':
      return examples.marathon;
    case 'custom':
      return examples.custom;
    default:
      return examples.placeholder;
  }
}

function describedBy(id: string, hint: boolean, error: boolean): string | undefined {
  const ids = [hint ? `${id}-hint` : null, error ? `${id}-error` : null].filter(
    (value): value is string => value !== null,
  );

  return ids.length > 0 ? ids.join(' ') : undefined;
}

export interface StepGoalProps {
  readonly values: GoalFormValues;
  readonly onChange: (next: GoalFormValues) => void;
  readonly errors: readonly GoalErrorCode[];
  readonly demoLoaded: boolean;
  readonly disabled?: boolean;
  readonly busy?: boolean;
  readonly onContinue: () => void;
  readonly onLoadDemo: () => void;
}

export function StepGoal({
  values,
  onChange,
  errors,
  demoLoaded,
  disabled = false,
  busy = false,
  onContinue,
  onLoadDemo,
}: StepGoalProps): ReactElement {
  const text = UI_TRANSLATION_EN.onboarding;
  const isDisabled = disabled || busy;
  const hasError = (code: GoalErrorCode): boolean => errors.includes(code);
  const fieldError = (code: GoalErrorCode): string | null =>
    hasError(code) ? goalErrorText(code) : null;
  const distanceError = fieldError('distance');
  const bGoalError = hasError('bGoalSlower') ? goalErrorText('bGoalSlower') : fieldError('bGoal');
  const targetTimeText = durationPartsToText(values.time);
  const bGoalHint =
    targetTimeText === ''
      ? text.goal.bGoalPlaceholder
      : formatUiText(text.goal.bGoalSlowerHint, { time: targetTimeText });

  return (
    <form
      className="mx-auto flex min-h-full w-full max-w-md flex-1 flex-col justify-between gap-[var(--form-section-gap)]"
      onSubmit={(event) => {
        event.preventDefault();
        onContinue();
      }}
    >
      <div className="flex flex-col gap-[var(--form-section-gap)]">
        <div className="mb-2 flex flex-col gap-2">
          <h2 className="text-[length:var(--font-size-heading)] font-extrabold leading-tight tracking-[var(--tracking-display)] text-[var(--foreground)]">
            {text.goal.heading}
          </h2>
          <p className="text-[length:var(--font-size-body)] text-[var(--muted-foreground)]">
            {text.goal.intro}
          </p>
        </div>

        <div
          id="onboarding-goal-distance"
          role="group"
          aria-labelledby="onboarding-goal-distance-label"
          aria-describedby={distanceError === null ? undefined : 'onboarding-goal-distance-error'}
          className="flex flex-col gap-[var(--form-label-gap)]"
        >
          <span
            id="onboarding-goal-distance-label"
            className="text-[length:var(--font-size-label)] font-bold leading-none text-[var(--color-text)]"
          >
            {text.goal.distanceLabel}
          </span>
          <div className="grid w-full grid-cols-4 gap-1.5">
            {GOAL_DISTANCE_PRESETS.map((preset) => {
              const label = text.goal.distanceOptions[preset.key];
              const selected = values.distancePreset === preset.value;

              return (
                <label
                  key={preset.value}
                  className={cn(
                    'relative flex min-h-11 h-12 cursor-pointer items-center justify-center rounded-[var(--radius-option)] border px-1 text-center shadow-none transition-colors',
                    'focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-[var(--color-primary)]',
                    selected
                      ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                      : 'border-[var(--color-primary)] bg-[var(--color-on-primary)] text-[var(--color-primary)]',
                    distanceError !== null && !selected ? 'border-[var(--color-error)]' : '',
                    isDisabled ? 'cursor-not-allowed opacity-50' : '',
                  )}
                >
                  <input
                    type="radio"
                    name="onboarding-goal-distance"
                    value={preset.value}
                    checked={selected}
                    disabled={isDisabled}
                    aria-invalid={distanceError !== null ? true : undefined}
                    aria-describedby={
                      distanceError === null ? undefined : 'onboarding-goal-distance-error'
                    }
                    onChange={() =>
                      onChange({ ...values, distancePreset: preset.value, customDistance: '' })
                    }
                    className="sr-only"
                  />
                  <span className="truncate text-[length:var(--font-size-hint)] font-bold leading-none sm:text-[length:var(--font-size-label)]">
                    {label}
                  </span>
                </label>
              );
            })}
          </div>
          {distanceError === null ? null : (
            <p
              id="onboarding-goal-distance-error"
              role="alert"
              className="text-[length:var(--font-size-hint)] font-semibold leading-snug text-[var(--color-error)]"
            >
              {distanceError}
            </p>
          )}
        </div>

        <FormField
          id="onboarding-goal-time"
          label={text.goal.timeLabel}
          hint={timeExampleFor(values.distancePreset)}
          error={fieldError('time')}
        >
          <DurationInput
            idPrefix="onboarding-goal-time"
            value={values.time}
            onChange={(time) => onChange({ ...values, time })}
            ariaLabel={text.goal.timeLabel}
            disabled={isDisabled}
            error={hasError('time')}
            describedBy={describedBy('onboarding-goal-time', true, hasError('time'))}
            variant="card"
          />
        </FormField>

        <FormField
          id="onboarding-goal-race-date"
          label={text.goal.raceDateLabel}
          htmlFor="onboarding-goal-race-date"
          error={fieldError('raceDate')}
        >
          <Input
            id="onboarding-goal-race-date"
            type="date"
            disabled={isDisabled}
            value={values.raceDate}
            aria-invalid={hasError('raceDate') ? true : undefined}
            aria-describedby={describedBy('onboarding-goal-race-date', false, hasError('raceDate'))}
            onChange={(event) => onChange({ ...values, raceDate: event.target.value })}
          />
        </FormField>

        <FormField
          id="onboarding-goal-b-goal"
          label={text.goal.bGoalLabel}
          optional
          hint={bGoalHint}
          error={bGoalError}
        >
          <DurationInput
            idPrefix="onboarding-goal-b-goal"
            value={values.bGoalTime}
            onChange={(bGoalTime) => onChange({ ...values, bGoalTime })}
            ariaLabel={text.goal.bGoalLabel}
            disabled={isDisabled}
            error={bGoalError !== null}
            describedBy={describedBy('onboarding-goal-b-goal', true, bGoalError !== null)}
            variant="compact"
          />
        </FormField>

        {hasError('goal') ? (
          <p role="alert" className="text-[length:var(--font-size-hint)] text-[var(--color-error)]">
            {goalErrorText('goal')}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-2">
        <Button
          type="submit"
          disabled={isDisabled}
          className="min-h-11 h-14 w-full text-[length:var(--font-size-body)] font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] active:opacity-90 disabled:opacity-50"
        >
          {text.continue}
        </Button>
        {busy ? (
          <p
            role="status"
            className="text-center text-[length:var(--font-size-hint)] text-[var(--muted-foreground)]"
          >
            {text.saving}
          </p>
        ) : null}
        <Button
          type="button"
          variant="link"
          onClick={onLoadDemo}
          disabled={isDisabled}
          className="min-h-11 self-center text-[length:var(--font-size-body)] font-bold text-[var(--color-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:opacity-50"
        >
          {text.loadDemo}
        </Button>
        {demoLoaded ? (
          <p role="status" className="text-[length:var(--font-size-hint)] text-[var(--foreground)]">
            <span className="font-bold">{text.demoLabel}:</span> {text.demoLoaded}
          </p>
        ) : null}
      </div>
    </form>
  );
}
