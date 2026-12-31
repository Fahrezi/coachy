import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import type { ReactElement } from 'react';

import { UI_TRANSLATION_EN } from '../ui/translation';
import { GOAL_DISTANCE_PRESETS, type GoalErrorCode, type GoalFormValues } from './goalForm';

const SELECT_CLASS =
  'min-h-11 w-full rounded-md border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-base text-[var(--foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-[var(--destructive)]';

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
      <div className="flex flex-col gap-1">
        <h2 className="text-xl font-semibold text-[var(--foreground)]">{text.goal.heading}</h2>
        <p className="text-base text-[var(--muted-foreground)]">{text.goal.intro}</p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="onboarding-goal-distance">{text.goal.distanceLabel}</Label>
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
          className={SELECT_CLASS}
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
          <Label htmlFor="onboarding-goal-custom-distance">{text.goal.customDistanceLabel}</Label>
          <Input
            id="onboarding-goal-custom-distance"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            disabled={disabled}
            placeholder={text.goal.customDistancePlaceholder}
            value={values.customDistance}
            onChange={(event) => onChange({ ...values, customDistance: event.target.value })}
          />
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor="onboarding-goal-time">{text.goal.timeLabel}</Label>
        <Input
          id="onboarding-goal-time"
          type="time"
          step={1}
          disabled={disabled}
          value={values.time}
          aria-describedby="onboarding-goal-time-hint"
          onChange={(event) => onChange({ ...values, time: event.target.value })}
        />
        <p id="onboarding-goal-time-hint" className="text-sm text-[var(--muted-foreground)]">
          {text.goal.timeHint}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="onboarding-goal-race-date">{text.goal.raceDateLabel}</Label>
        <Input
          id="onboarding-goal-race-date"
          type="date"
          disabled={disabled}
          value={values.raceDate}
          onChange={(event) => onChange({ ...values, raceDate: event.target.value })}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="onboarding-goal-b-goal">{text.goal.bGoalLabel}</Label>
        <Input
          id="onboarding-goal-b-goal"
          type="time"
          step={1}
          disabled={disabled}
          value={values.bGoalTime}
          aria-describedby="onboarding-goal-b-goal-hint"
          onChange={(event) => onChange({ ...values, bGoalTime: event.target.value })}
        />
        <p id="onboarding-goal-b-goal-hint" className="text-sm text-[var(--muted-foreground)]">
          {text.goal.bGoalPlaceholder}
        </p>
      </div>

      {errors.length > 0 ? (
        <ul role="alert" className="flex flex-col gap-1 text-base text-[var(--danger)]">
          {errors.map((code) => (
            <li key={code}>{goalErrorText(code)}</li>
          ))}
        </ul>
      ) : null}

      <div className="flex flex-col gap-2">
        <Button
          type="button"
          variant="secondary"
          onClick={onLoadDemo}
          disabled={disabled}
          className="w-full"
        >
          {text.loadDemo}
        </Button>
        {demoLoaded ? (
          <p role="status" className="text-base text-[var(--foreground)]">
            <span className="font-semibold">{text.demoLabel}:</span> {text.demoLoaded}
          </p>
        ) : null}
      </div>
    </section>
  );
}
