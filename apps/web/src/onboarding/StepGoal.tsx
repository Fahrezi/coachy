import type { ReactElement } from 'react';

import { UI_TRANSLATION_EN } from '../ui/translation';
import { GOAL_DISTANCE_PRESETS, type GoalErrorCode, type GoalFormValues } from './goalForm';

const INPUT_CLASS =
  'min-h-11 w-full rounded-md border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-base text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] aria-invalid:border-[var(--destructive)] min-h-11 w-full px-3 text-base';
const LABEL_CLASS = 'text-base font-medium text-[var(--foreground)] dark:text-[var(--foreground)]';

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
    default:
      return errors.goal;
  }
}

export interface StepGoalProps {
  readonly values: GoalFormValues;
  readonly onChange: (next: GoalFormValues) => void;
  readonly errors: readonly GoalErrorCode[];
  readonly demoLoaded: boolean;
  readonly disabled?: boolean;
  readonly onLoadDemo: () => void;
}

export function StepGoal({
  values,
  onChange,
  errors,
  demoLoaded,
  disabled = false,
  onLoadDemo,
}: StepGoalProps): ReactElement {
  const text = UI_TRANSLATION_EN.onboarding;

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
        {text.goal.heading}
      </h2>
      <p className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
        {text.goal.intro}
      </p>

      <div className="flex flex-col gap-2">
        <label htmlFor="onboarding-goal-distance" className={LABEL_CLASS}>
          {text.goal.distanceLabel}
        </label>
        <select
          id="onboarding-goal-distance"
          disabled={disabled}
          value={values.distancePreset}
          onChange={(event) =>
            onChange({
              ...values,
              distancePreset: event.target.value as GoalFormValues['distancePreset'],
            })
          }
          className={INPUT_CLASS}
        >
          <option value="">{text.goal.distanceOptions.placeholder}</option>
          {GOAL_DISTANCE_PRESETS.map((preset) => (
            <option key={preset.value} value={preset.value}>
              {text.goal.distanceOptions[preset.key]}
            </option>
          ))}
          <option value="custom">{text.goal.distanceOptions.custom}</option>
        </select>
      </div>

      {values.distancePreset === 'custom' ? (
        <div className="flex flex-col gap-2">
          <label htmlFor="onboarding-goal-custom-distance" className={LABEL_CLASS}>
            {text.goal.customDistanceLabel}
          </label>
          <input
            id="onboarding-goal-custom-distance"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            disabled={disabled}
            value={values.customDistance}
            onChange={(event) => onChange({ ...values, customDistance: event.target.value })}
            className={INPUT_CLASS}
          />
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        <label htmlFor="onboarding-goal-time" className={LABEL_CLASS}>
          {text.goal.timeLabel}
        </label>
        <input
          id="onboarding-goal-time"
          type="time"
          step={1}
          disabled={disabled}
          value={values.time}
          aria-describedby="onboarding-goal-time-hint"
          onChange={(event) => onChange({ ...values, time: event.target.value })}
          className={INPUT_CLASS}
        />
        <p
          id="onboarding-goal-time-hint"
          className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]"
        >
          {text.goal.timeHint}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="onboarding-goal-race-date" className={LABEL_CLASS}>
          {text.goal.raceDateLabel}
        </label>
        <input
          id="onboarding-goal-race-date"
          type="date"
          disabled={disabled}
          value={values.raceDate}
          onChange={(event) => onChange({ ...values, raceDate: event.target.value })}
          className={INPUT_CLASS}
        />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="onboarding-goal-b-goal" className={LABEL_CLASS}>
          {text.goal.bGoalLabel}
        </label>
        <input
          id="onboarding-goal-b-goal"
          type="time"
          step={1}
          disabled={disabled}
          value={values.bGoalTime}
          aria-describedby="onboarding-goal-b-goal-hint"
          onChange={(event) => onChange({ ...values, bGoalTime: event.target.value })}
          className={INPUT_CLASS}
        />
        <p
          id="onboarding-goal-b-goal-hint"
          className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]"
        >
          {text.goal.bGoalPlaceholder}
        </p>
      </div>

      {errors.length > 0 ? (
        <ul
          role="alert"
          className="flex flex-col gap-1 text-base text-[var(--warning)] text-[var(--warning)]"
        >
          {errors.map((code) => (
            <li key={code}>{goalErrorText(code)}</li>
          ))}
        </ul>
      ) : null}

      <div className="flex flex-col gap-2">
        <button
          type="button"
          onClick={onLoadDemo}
          disabled={disabled}
          className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] min-h-11 px-3 text-sm font-medium disabled:opacity-60 dark:bg-[var(--card)]"
        >
          {text.loadDemo}
        </button>
        {demoLoaded ? (
          <p
            role="status"
            className="text-base text-[var(--foreground)] dark:text-[var(--foreground)]"
          >
            <span className="font-semibold">{text.demoLabel}:</span> {text.demoLoaded}
          </p>
        ) : null}
      </div>
    </section>
  );
}
