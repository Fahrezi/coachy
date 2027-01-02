import type { ReactElement } from 'react';

import { DurationInput } from '../components/form/DurationInput';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';
import { GOAL_DISTANCE_PRESETS, type GoalFormValues } from '../onboarding/goalForm';
import { UI_TRANSLATION_EN } from '../ui/translation';
import type { PlanUpdateGoalErrorCode } from './formState';

const TEXT = UI_TRANSLATION_EN.planUpdate;

const OPTIONS = [
  ...GOAL_DISTANCE_PRESETS.map((preset) => ({
    value: preset.value,
    label: TEXT.goal.distanceOptions[preset.key],
  })),
  { value: 'custom', label: TEXT.goal.distanceOptions.custom },
] as const;

export interface StepGoalTypeProps {
  readonly values: GoalFormValues;
  readonly onChange: (next: GoalFormValues) => void;
  readonly errors: readonly PlanUpdateGoalErrorCode[];
  readonly disabled?: boolean;
}

function goalErrorText(code: PlanUpdateGoalErrorCode): string {
  return TEXT.goal.errors[code];
}

export function StepGoalType({
  values,
  onChange,
  errors,
  disabled = false,
}: StepGoalTypeProps): ReactElement {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold text-[var(--foreground)]">{TEXT.goal.heading}</h2>
      <p className="text-base text-[var(--muted-foreground)]">{TEXT.goal.intro}</p>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-base font-medium text-[var(--foreground)]">
          {TEXT.goal.runTypeLegend}
        </legend>
        <RadioGroup
          value={values.distancePreset}
          onValueChange={(value) =>
            onChange({ ...values, distancePreset: value as GoalFormValues['distancePreset'] })
          }
          aria-label={TEXT.goal.runTypeLegend}
        >
          {OPTIONS.map((option) => (
            <div
              key={option.value}
              onClick={() => {
                if (!disabled) {
                  onChange({
                    ...values,
                    distancePreset: option.value as GoalFormValues['distancePreset'],
                  });
                }
              }}
              className="flex min-h-11 items-center gap-3 rounded-md border border-[var(--border)] bg-[var(--card)] px-3"
            >
              <RadioGroupItem
                value={option.value}
                id={`plan-update-distance-${option.value}`}
                aria-label={option.label}
                disabled={disabled}
              />
              <span className="text-base text-[var(--foreground)]">{option.label}</span>
            </div>
          ))}
        </RadioGroup>
      </fieldset>

      {values.distancePreset === 'custom' ? (
        <div className="flex flex-col gap-2">
          <Label htmlFor="plan-update-custom-distance">{TEXT.goal.customDistanceLabel}</Label>
          <Input
            id="plan-update-custom-distance"
            type="number"
            inputMode="decimal"
            min="0"
            step="any"
            disabled={disabled}
            value={values.customDistance}
            onChange={(event) => onChange({ ...values, customDistance: event.target.value })}
          />
        </div>
      ) : null}

      <div className="flex flex-col gap-2">
        <Label htmlFor="plan-update-goal-time-hours">{TEXT.goal.expectedTimeLabel}</Label>
        <DurationInput
          idPrefix="plan-update-goal-time"
          ariaLabel={TEXT.goal.expectedTimeLabel}
          disabled={disabled}
          value={values.time}
          describedBy="plan-update-goal-time-hint"
          onChange={(value) => onChange({ ...values, time: value })}
        />
        <p id="plan-update-goal-time-hint" className="text-sm text-[var(--muted-foreground)]">
          {TEXT.goal.expectedTimeHint}
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="plan-update-race-date">{TEXT.goal.raceDateLabel}</Label>
        <Input
          id="plan-update-race-date"
          type="date"
          disabled={disabled}
          value={values.raceDate}
          onChange={(event) => onChange({ ...values, raceDate: event.target.value })}
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label htmlFor="plan-update-b-goal-hours">{TEXT.goal.bGoalLabel}</Label>
        <DurationInput
          idPrefix="plan-update-b-goal"
          ariaLabel={TEXT.goal.bGoalLabel}
          disabled={disabled}
          value={values.bGoalTime}
          describedBy="plan-update-b-goal-hint"
          variant="compact"
          onChange={(value) => onChange({ ...values, bGoalTime: value })}
        />
        <p id="plan-update-b-goal-hint" className="text-sm text-[var(--muted-foreground)]">
          {TEXT.goal.bGoalHint}
        </p>
      </div>

      {errors.length > 0 ? (
        <ul role="alert" className="flex flex-col gap-1 text-base text-[var(--danger)]">
          {errors.map((code) => (
            <li key={code}>{goalErrorText(code)}</li>
          ))}
        </ul>
      ) : null}
    </section>
  );
}
