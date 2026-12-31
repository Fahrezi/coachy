import { useEffect, useRef, type ChangeEvent, type ReactElement } from 'react';

import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Checkbox } from '../components/ui/checkbox';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { UI_TRANSLATION_EN, formatUiText } from '../ui/translation';
import {
  RESULT_DISTANCE_PRESETS,
  WEEKDAYS,
  emptyResultRow,
  toggleWeekday,
  type ProfileError,
  type ProfileErrorCode,
  type ProfileFormValues,
  type ResultRowValues,
} from './profileForm';
import type { Weekday } from '@coach/shared';

/**
 * The shared profile / availability editor (REQ-F02-3, REQ-F02-4, REQ-F02-10).
 *
 * Used by wizard step 2 (fitness fields), step 3 (availability) and the Fitness screen (full).
 * Every input is labelled, every control is at least 44 px tall, and every string comes from the
 * one translation file. Values are React text, never markup.
 */
export type ProfileEditorMode = 'fitness' | 'availability' | 'full';

export interface ProfileEditorProps {
  readonly idPrefix: string;
  readonly values: ProfileFormValues;
  readonly onChange: (next: ProfileFormValues) => void;
  readonly mode: ProfileEditorMode;
  readonly disabled?: boolean;
  readonly errors?: readonly ProfileError[];
}

const SELECT_CLASS =
  'min-h-11 w-full rounded-md border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-base text-[var(--foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-[var(--destructive)]';

function errorTemplate(code: ProfileErrorCode): string {
  const errors = UI_TRANSLATION_EN.onboarding.fitness.errors;

  switch (code) {
    case 'resultsRequired':
      return errors.resultsRequired;
    case 'resultDistance':
      return errors.resultDistance;
    case 'resultTime':
      return errors.resultTime;
    case 'resultDate':
      return errors.resultDate;
    case 'longestRun':
      return errors.longestRun;
    case 'weeklyKm':
      return errors.weeklyKm;
    case 'experience':
      return errors.experience;
    case 'injury':
      return errors.injury;
    case 'heartRate':
      return errors.heartRate;
    case 'age':
      return errors.age;
    case 'days':
      return errors.days;
    default:
      return errors.profile;
  }
}

export function ProfileErrorList({
  errors,
  id,
}: {
  readonly errors: readonly ProfileError[];
  readonly id?: string;
}): ReactElement | null {
  if (errors.length === 0) {
    return null;
  }

  return (
    <ul id={id} role="alert" className="flex flex-col gap-1 text-base text-[var(--danger)]">
      {errors.map((error) => (
        <li key={`${error.code}:${error.index ?? ''}`}>
          {formatUiText(errorTemplate(error.code), { index: String((error.index ?? 0) + 1) })}
        </li>
      ))}
    </ul>
  );
}

function FieldError({ message }: { readonly message: string | null }): ReactElement | null {
  if (message === null) {
    return null;
  }

  return <p className="text-sm font-medium text-[var(--danger)]">{message}</p>;
}

export function ProfileEditor({
  idPrefix,
  values,
  onChange,
  mode,
  disabled = false,
  errors = [],
}: ProfileEditorProps): ReactElement {
  const text = UI_TRANSLATION_EN.onboarding;
  const showFitness = mode === 'fitness' || mode === 'full';
  const showAvailability = mode === 'availability' || mode === 'full';
  const containerRef = useRef<HTMLDivElement>(null);
  const errorListId = `${idPrefix}-profile-errors`;

  useEffect(() => {
    if (errors.length === 0) {
      return;
    }

    containerRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [errors]);

  function hasError(code: ProfileErrorCode, index?: number): boolean {
    return errors.some(
      (error) =>
        error.code === code &&
        (index === undefined || error.index === undefined || error.index === index),
    );
  }

  function fieldDescribedBy(invalid: boolean): string | undefined {
    return invalid && errors.length > 0 ? errorListId : undefined;
  }

  function errorMessage(codes: readonly ProfileErrorCode[], index?: number): string | null {
    const match = errors.find(
      (error) =>
        codes.includes(error.code) &&
        (index === undefined || error.index === undefined || error.index === index),
    );

    if (match === undefined) {
      return null;
    }

    return formatUiText(errorTemplate(match.code), { index: String((match.index ?? 0) + 1) });
  }

  function resultRowInvalid(index: number): boolean {
    return (
      hasError('resultsRequired') ||
      hasError('resultDistance', index) ||
      hasError('resultTime', index) ||
      hasError('resultDate', index)
    );
  }

  function updateResult(index: number, patch: Partial<ResultRowValues>): void {
    onChange({
      ...values,
      results: values.results.map((row, rowIndex) =>
        rowIndex === index ? { ...row, ...patch } : row,
      ),
    });
  }

  function addResult(): void {
    onChange({ ...values, results: [...values.results, emptyResultRow()] });
  }

  function removeResult(index: number): void {
    onChange({
      ...values,
      results: values.results.filter((_, rowIndex) => rowIndex !== index),
    });
  }

  const longestRunInvalid = hasError('longestRun');
  const weeklyKmInvalid = hasError('weeklyKm');
  const experienceInvalid = hasError('experience');
  const injuryInvalid = hasError('injury');
  const heartRateInvalid = hasError('heartRate');
  const ageInvalid = hasError('age');
  const daysInvalid = hasError('days');

  return (
    <div ref={containerRef} className="flex flex-col gap-4">
      {showFitness ? (
        <>
          <section className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
              <h3 className="text-lg font-semibold tracking-[var(--tracking-display)] text-[var(--foreground)]">
                {text.fitness.resultsHeading}
              </h3>
              <p className="text-sm text-[var(--muted-foreground)]">{text.fitness.resultsHint}</p>
            </div>
            {values.results.map((row, index) => {
              const distanceInvalid =
                hasError('resultsRequired') || hasError('resultDistance', index);
              const timeInvalid = hasError('resultTime', index);
              const dateInvalid = hasError('resultDate', index);
              const rowInvalid = resultRowInvalid(index);

              return (
                <Card key={index} className="flex flex-col overflow-hidden">
                  <CardHeader className="pb-3">
                    <CardTitle>
                      {formatUiText(text.fitness.resultNumber, { index: String(index + 1) })}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-col gap-3">
                    <div className="flex flex-col gap-2">
                      <Label htmlFor={`${idPrefix}-result-${index}-distance`}>
                        {text.fitness.resultDistanceLabel}
                      </Label>
                      <select
                        id={`${idPrefix}-result-${index}-distance`}
                        disabled={disabled}
                        aria-invalid={distanceInvalid || undefined}
                        aria-describedby={fieldDescribedBy(rowInvalid)}
                        value={row.distancePreset}
                        onChange={(event: ChangeEvent<HTMLSelectElement>) => {
                          const preset = event.target.value;
                          updateResult(index, {
                            distancePreset: preset,
                            distance: preset === 'custom' ? '' : preset,
                          });
                        }}
                        className={SELECT_CLASS}
                      >
                        <option value="">{text.fitness.resultDistanceOptions.placeholder}</option>
                        {RESULT_DISTANCE_PRESETS.map((preset) => (
                          <option key={preset.value} value={preset.value}>
                            {text.fitness.resultDistanceOptions[preset.key]}
                          </option>
                        ))}
                        <option value="custom">{text.fitness.resultDistanceOptions.custom}</option>
                      </select>
                      <FieldError
                        message={errorMessage(['resultsRequired', 'resultDistance'], index) ?? null}
                      />
                    </div>
                    {row.distancePreset === 'custom' ? (
                      <div className="flex flex-col gap-2">
                        <Label htmlFor={`${idPrefix}-result-${index}-custom-distance`}>
                          {text.fitness.resultCustomDistanceLabel}
                        </Label>
                        <Input
                          id={`${idPrefix}-result-${index}-custom-distance`}
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="any"
                          disabled={disabled}
                          placeholder={text.fitness.resultCustomPlaceholder}
                          aria-invalid={distanceInvalid || undefined}
                          aria-describedby={fieldDescribedBy(rowInvalid)}
                          value={row.distance}
                          onChange={(event: ChangeEvent<HTMLInputElement>) =>
                            updateResult(index, { distance: event.target.value })
                          }
                        />
                        <FieldError message={errorMessage(['resultDistance'], index)} />
                      </div>
                    ) : null}
                    <div className="flex flex-col gap-2">
                      <Label htmlFor={`${idPrefix}-result-${index}-time`}>
                        {text.fitness.resultTimeLabel}
                      </Label>
                      <Input
                        id={`${idPrefix}-result-${index}-time`}
                        type="time"
                        step={1}
                        disabled={disabled}
                        aria-invalid={timeInvalid || undefined}
                        aria-describedby={fieldDescribedBy(rowInvalid)}
                        value={row.time}
                        onChange={(event: ChangeEvent<HTMLInputElement>) =>
                          updateResult(index, { time: event.target.value })
                        }
                      />
                      <FieldError message={errorMessage(['resultTime'], index)} />
                    </div>
                    <div className="flex flex-col gap-2">
                      <Label htmlFor={`${idPrefix}-result-${index}-date`}>
                        {text.fitness.resultDateLabel}
                      </Label>
                      <Input
                        id={`${idPrefix}-result-${index}-date`}
                        type="date"
                        disabled={disabled}
                        aria-invalid={dateInvalid || undefined}
                        aria-describedby={fieldDescribedBy(rowInvalid)}
                        value={row.date}
                        onChange={(event: ChangeEvent<HTMLInputElement>) =>
                          updateResult(index, { date: event.target.value })
                        }
                      />
                      <FieldError message={errorMessage(['resultDate'], index)} />
                    </div>
                    <div className="flex min-h-11 items-center gap-2">
                      <Checkbox
                        id={`${idPrefix}-result-${index}-all-out`}
                        checked={row.allOut}
                        disabled={disabled}
                        onChange={(event: ChangeEvent<HTMLInputElement>) =>
                          updateResult(index, { allOut: event.target.checked })
                        }
                      />
                      <Label
                        htmlFor={`${idPrefix}-result-${index}-all-out`}
                        className="cursor-pointer text-base font-normal"
                      >
                        {text.fitness.resultAllOutLabel}
                      </Label>
                    </div>
                    <div>
                      <Button
                        type="button"
                        variant="secondary"
                        disabled={disabled || values.results.length <= 1}
                        onClick={() => removeResult(index)}
                      >
                        {formatUiText(text.fitness.removeResult, {
                          index: String(index + 1),
                        })}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
            <Button
              type="button"
              variant="secondary"
              disabled={disabled}
              onClick={addResult}
              className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] active:opacity-90 disabled:opacity-50"
            >
              {text.fitness.addResult}
            </Button>
          </section>

          <div className="flex flex-col gap-2">
            <Label htmlFor={`${idPrefix}-longest-run`}>{text.fitness.longestRunLabel}</Label>
            <Input
              id={`${idPrefix}-longest-run`}
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              disabled={disabled}
              placeholder={text.fitness.placeholders.longestRun}
              aria-invalid={longestRunInvalid || undefined}
              aria-describedby={fieldDescribedBy(longestRunInvalid)}
              value={values.longestRecentRunKm}
              onChange={(event) => onChange({ ...values, longestRecentRunKm: event.target.value })}
            />
            <FieldError message={errorMessage(['longestRun'])} />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor={`${idPrefix}-weekly-km`}>{text.fitness.weeklyKmLabel}</Label>
            <Input
              id={`${idPrefix}-weekly-km`}
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              disabled={disabled}
              placeholder={text.fitness.placeholders.weeklyKm}
              aria-invalid={weeklyKmInvalid || undefined}
              aria-describedby={fieldDescribedBy(weeklyKmInvalid)}
              value={values.avgWeeklyKm4w}
              onChange={(event) => onChange({ ...values, avgWeeklyKm4w: event.target.value })}
            />
            <FieldError message={errorMessage(['weeklyKm'])} />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor={`${idPrefix}-experience-months`}>
              {text.fitness.experienceMonthsLabel}
            </Label>
            <Input
              id={`${idPrefix}-experience-months`}
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              disabled={disabled}
              placeholder={text.fitness.placeholders.experienceMonths}
              aria-invalid={experienceInvalid || undefined}
              aria-describedby={fieldDescribedBy(experienceInvalid)}
              value={values.experienceMonths}
              onChange={(event) => onChange({ ...values, experienceMonths: event.target.value })}
            />
            <FieldError message={errorMessage(['experience'])} />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor={`${idPrefix}-injury`}>{text.fitness.injuryLabel}</Label>
            <select
              id={`${idPrefix}-injury`}
              disabled={disabled}
              aria-invalid={injuryInvalid || undefined}
              aria-describedby={fieldDescribedBy(injuryInvalid)}
              value={values.injuryHistory}
              onChange={(event) =>
                onChange({
                  ...values,
                  injuryHistory: event.target.value as ProfileFormValues['injuryHistory'],
                })
              }
              className={SELECT_CLASS}
            >
              <option value="">{text.fitness.injuryOptions.placeholder}</option>
              <option value="none">{text.fitness.injuryOptions.none}</option>
              <option value="minor">{text.fitness.injuryOptions.minor}</option>
              <option value="recurring">{text.fitness.injuryOptions.recurring}</option>
            </select>
            <FieldError message={errorMessage(['injury'])} />
          </div>

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-2">
              <Label htmlFor={`${idPrefix}-resting-hr`}>{text.fitness.restingHrLabel}</Label>
              <Input
                id={`${idPrefix}-resting-hr`}
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                disabled={disabled}
                placeholder={text.fitness.placeholders.restingHr}
                aria-invalid={heartRateInvalid || undefined}
                aria-describedby={fieldDescribedBy(heartRateInvalid)}
                value={values.restingHr}
                onChange={(event) => onChange({ ...values, restingHr: event.target.value })}
              />
              <FieldError message={errorMessage(['heartRate'])} />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor={`${idPrefix}-max-hr`}>{text.fitness.maxHrLabel}</Label>
              <Input
                id={`${idPrefix}-max-hr`}
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                disabled={disabled}
                placeholder={text.fitness.placeholders.maxHr}
                aria-invalid={heartRateInvalid || undefined}
                aria-describedby={fieldDescribedBy(heartRateInvalid)}
                value={values.maxHr}
                onChange={(event) => onChange({ ...values, maxHr: event.target.value })}
              />
            </div>
            <div className="flex flex-col gap-2">
              <Label htmlFor={`${idPrefix}-age`}>{text.fitness.ageLabel}</Label>
              <Input
                id={`${idPrefix}-age`}
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                disabled={disabled}
                placeholder={text.fitness.placeholders.age}
                aria-invalid={ageInvalid || undefined}
                aria-describedby={fieldDescribedBy(ageInvalid)}
                value={values.age}
                onChange={(event) => onChange({ ...values, age: event.target.value })}
              />
              <FieldError message={errorMessage(['age'])} />
            </div>
          </div>
        </>
      ) : null}

      {showAvailability ? (
        <section className="flex flex-col gap-3">
          <p className="text-sm text-[var(--muted-foreground)]">{text.availability.intro}</p>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-base font-semibold text-[var(--foreground)]">
              {text.availability.runDaysLegend}
            </legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {WEEKDAYS.map((day) => (
                <div
                  key={`run-${day}`}
                  className="flex min-h-11 items-center gap-2 rounded-md border border-[var(--input)] bg-[var(--card)] px-3"
                >
                  <Checkbox
                    id={`${idPrefix}-run-${day}`}
                    name={`${idPrefix}-run-${day}`}
                    checked={values.runDays.includes(day)}
                    disabled={disabled}
                    aria-invalid={daysInvalid || undefined}
                    aria-describedby={fieldDescribedBy(daysInvalid)}
                    onChange={() =>
                      onChange({ ...values, runDays: toggleWeekday(values.runDays, day) })
                    }
                  />
                  <Label
                    htmlFor={`${idPrefix}-run-${day}`}
                    className="flex-1 cursor-pointer py-2 text-base font-normal"
                  >
                    {text.availability.weekdays[day]}
                  </Label>
                </div>
              ))}
            </div>
            <FieldError message={errorMessage(['days'])} />
          </fieldset>
          <p className="text-base font-medium text-[var(--foreground)]">
            {formatUiText(text.availability.runsPerWeek, {
              count: String(values.runDays.length),
            })}
          </p>
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-base font-semibold text-[var(--foreground)]">
              {text.availability.strengthDaysLegend}
            </legend>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {WEEKDAYS.map((day) => (
                <div
                  key={`strength-${day}`}
                  className="flex min-h-11 items-center gap-2 rounded-md border border-[var(--input)] bg-[var(--card)] px-3"
                >
                  <Checkbox
                    id={`${idPrefix}-strength-${day}`}
                    name={`${idPrefix}-strength-${day}`}
                    checked={values.strengthDays.includes(day)}
                    disabled={disabled}
                    aria-invalid={daysInvalid || undefined}
                    aria-describedby={fieldDescribedBy(daysInvalid)}
                    onChange={() =>
                      onChange({
                        ...values,
                        strengthDays: toggleWeekday(values.strengthDays, day),
                      })
                    }
                  />
                  <Label
                    htmlFor={`${idPrefix}-strength-${day}`}
                    className="flex-1 cursor-pointer py-2 text-base font-normal"
                  >
                    {text.availability.weekdays[day]}
                  </Label>
                </div>
              ))}
            </div>
          </fieldset>
        </section>
      ) : null}
    </div>
  );
}

/** Weekday label helper shared by previews (never displays an empty string). */
export function weekdayLabel(day: Weekday | string): string {
  const labels = UI_TRANSLATION_EN.onboarding.availability.weekdays;

  return day in labels ? labels[day as Weekday] : day;
}
