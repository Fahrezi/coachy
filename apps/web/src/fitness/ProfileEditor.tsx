import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { useEffect, useRef, type ChangeEvent, type ReactElement } from 'react';

import { UI_TRANSLATION_EN, formatUiText } from '../ui/translation';
import {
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

const INPUT_CLASS =
  'min-h-11 w-full rounded-md border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-base text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] aria-invalid:border-[var(--destructive)] min-h-11 w-full px-3 text-base';
const LABEL_CLASS = 'text-base font-medium text-[var(--foreground)]';
const SECONDARY_BUTTON_CLASS =
  'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] min-h-11 px-3 text-sm font-medium disabled:opacity-60';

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
        error.code === code && (index === undefined || error.index === undefined || error.index === index),
    );
  }

  function fieldDescribedBy(invalid: boolean): string | undefined {
    return invalid && errors.length > 0 ? errorListId : undefined;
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

  return (
    <div ref={containerRef} className="flex flex-col gap-4">
      {showFitness ? (
        <>
          <section className="flex flex-col gap-2">
            <h3 className="text-base font-semibold text-[var(--foreground)]">
              {text.fitness.resultsHeading}
            </h3>
            <p className="text-sm text-[var(--muted-foreground)]">{text.fitness.resultsHint}</p>
            {values.results.map((row, index) => (
              <fieldset
                key={index}
                className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] flex flex-col gap-2 p-3"
              >
                <legend className="px-1 text-sm font-semibold text-[var(--foreground)]">
                  {formatUiText(text.fitness.resultNumber, { index: String(index + 1) })}
                </legend>
                <label htmlFor={`${idPrefix}-result-${index}-distance`} className={LABEL_CLASS}>
                  {text.fitness.resultDistanceLabel}
                </label>
                <Input
                  id={`${idPrefix}-result-${index}-distance`}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  disabled={disabled}
                  aria-invalid={resultRowInvalid(index) || undefined}
                  aria-describedby={fieldDescribedBy(resultRowInvalid(index))}
                  value={row.distance}
                  onChange={(event: ChangeEvent<HTMLInputElement>) =>
                    updateResult(index, { distance: event.target.value })
                  }
                  className={INPUT_CLASS}
                />
                <label htmlFor={`${idPrefix}-result-${index}-time`} className={LABEL_CLASS}>
                  {text.fitness.resultTimeLabel}
                </label>
                <Input
                  id={`${idPrefix}-result-${index}-time`}
                  type="time"
                  step={1}
                  disabled={disabled}
                  aria-invalid={resultRowInvalid(index) || undefined}
                  aria-describedby={fieldDescribedBy(resultRowInvalid(index))}
                  value={row.time}
                  onChange={(event: ChangeEvent<HTMLInputElement>) =>
                    updateResult(index, { time: event.target.value })
                  }
                  className={INPUT_CLASS}
                />
                <label htmlFor={`${idPrefix}-result-${index}-date`} className={LABEL_CLASS}>
                  {text.fitness.resultDateLabel}
                </label>
                <Input
                  id={`${idPrefix}-result-${index}-date`}
                  type="date"
                  disabled={disabled}
                  aria-invalid={resultRowInvalid(index) || undefined}
                  aria-describedby={fieldDescribedBy(resultRowInvalid(index))}
                  value={row.date}
                  onChange={(event: ChangeEvent<HTMLInputElement>) =>
                    updateResult(index, { date: event.target.value })
                  }
                  className={INPUT_CLASS}
                />
                <label className="flex min-h-11 items-center gap-2 text-base text-[var(--foreground)]">
                  <input
                    type="checkbox"
                    checked={row.allOut}
                    disabled={disabled}
                    onChange={(event: ChangeEvent<HTMLInputElement>) =>
                      updateResult(index, { allOut: event.target.checked })
                    }
                    className="min-h-11 min-w-11"
                  />
                  <span>{text.fitness.resultAllOutLabel}</span>
                </label>
                <div>
                  <Button
                    type="button"
                    disabled={disabled || values.results.length <= 1}
                    onClick={() => removeResult(index)}
                    className={SECONDARY_BUTTON_CLASS}
                  >
                    {formatUiText(text.fitness.removeResult, { index: String(index + 1) })}
                  </Button>
                </div>
              </fieldset>
            ))}
            <div>
              <Button
                type="button"
                disabled={disabled}
                onClick={addResult}
                className={SECONDARY_BUTTON_CLASS}
              >
                {text.fitness.addResult}
              </Button>
            </div>
          </section>

          <div className="flex flex-col gap-2">
            <label htmlFor={`${idPrefix}-longest-run`} className={LABEL_CLASS}>
              {text.fitness.longestRunLabel}
            </label>
            <Input
              id={`${idPrefix}-longest-run`}
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              disabled={disabled}
              aria-invalid={hasError('longestRun') || undefined}
              aria-describedby={fieldDescribedBy(hasError('longestRun'))}
              value={values.longestRecentRunKm}
              onChange={(event) => onChange({ ...values, longestRecentRunKm: event.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor={`${idPrefix}-weekly-km`} className={LABEL_CLASS}>
              {text.fitness.weeklyKmLabel}
            </label>
            <Input
              id={`${idPrefix}-weekly-km`}
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              disabled={disabled}
              aria-invalid={hasError('weeklyKm') || undefined}
              aria-describedby={fieldDescribedBy(hasError('weeklyKm'))}
              value={values.avgWeeklyKm4w}
              onChange={(event) => onChange({ ...values, avgWeeklyKm4w: event.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor={`${idPrefix}-experience-years`} className={LABEL_CLASS}>
              {text.fitness.experienceYearsLabel}
            </label>
            <Input
              id={`${idPrefix}-experience-years`}
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              disabled={disabled}
              aria-invalid={hasError('experience') || undefined}
              aria-describedby={fieldDescribedBy(hasError('experience'))}
              value={values.experienceYears}
              onChange={(event) => onChange({ ...values, experienceYears: event.target.value })}
              className={INPUT_CLASS}
            />
            <label htmlFor={`${idPrefix}-experience-months`} className={LABEL_CLASS}>
              {text.fitness.experienceMonthsLabel}
            </label>
            <Input
              id={`${idPrefix}-experience-months`}
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              disabled={disabled}
              aria-invalid={hasError('experience') || undefined}
              aria-describedby={fieldDescribedBy(hasError('experience'))}
              value={values.experienceMonths}
              onChange={(event) => onChange({ ...values, experienceMonths: event.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor={`${idPrefix}-injury`} className={LABEL_CLASS}>
              {text.fitness.injuryLabel}
            </label>
            <select
              id={`${idPrefix}-injury`}
              disabled={disabled}
              aria-invalid={hasError('injury') || undefined}
              aria-describedby={fieldDescribedBy(hasError('injury'))}
              value={values.injuryHistory}
              onChange={(event) =>
                onChange({
                  ...values,
                  injuryHistory: event.target.value as ProfileFormValues['injuryHistory'],
                })
              }
              className={INPUT_CLASS}
            >
              <option value="">{text.fitness.injuryOptions.placeholder}</option>
              <option value="none">{text.fitness.injuryOptions.none}</option>
              <option value="minor">{text.fitness.injuryOptions.minor}</option>
              <option value="recurring">{text.fitness.injuryOptions.recurring}</option>
            </select>
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor={`${idPrefix}-resting-hr`} className={LABEL_CLASS}>
              {text.fitness.restingHrLabel}
            </label>
            <Input
              id={`${idPrefix}-resting-hr`}
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              disabled={disabled}
              aria-invalid={hasError('heartRate') || undefined}
              aria-describedby={fieldDescribedBy(hasError('heartRate'))}
              value={values.restingHr}
              onChange={(event) => onChange({ ...values, restingHr: event.target.value })}
              className={INPUT_CLASS}
            />
            <label htmlFor={`${idPrefix}-max-hr`} className={LABEL_CLASS}>
              {text.fitness.maxHrLabel}
            </label>
            <Input
              id={`${idPrefix}-max-hr`}
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              disabled={disabled}
              aria-invalid={hasError('heartRate') || undefined}
              aria-describedby={fieldDescribedBy(hasError('heartRate'))}
              value={values.maxHr}
              onChange={(event) => onChange({ ...values, maxHr: event.target.value })}
              className={INPUT_CLASS}
            />
            <label htmlFor={`${idPrefix}-age`} className={LABEL_CLASS}>
              {text.fitness.ageLabel}
            </label>
            <Input
              id={`${idPrefix}-age`}
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              disabled={disabled}
              aria-invalid={hasError('age') || undefined}
              aria-describedby={fieldDescribedBy(hasError('age'))}
              value={values.age}
              onChange={(event) => onChange({ ...values, age: event.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </>
      ) : null}

      {showAvailability ? (
        <section className="flex flex-col gap-3">
          <h3 className="text-base font-semibold text-[var(--foreground)]">
            {text.availability.heading}
          </h3>
          <p className="text-sm text-[var(--muted-foreground)]">{text.availability.intro}</p>
          <fieldset className="flex flex-col gap-2">
            <legend className={LABEL_CLASS}>{text.availability.runDaysLegend}</legend>
            {WEEKDAYS.map((day) => (
              <label
                key={`run-${day}`}
                className="flex min-h-11 items-center gap-2 text-base text-[var(--foreground)]"
              >
                <input
                  type="checkbox"
                  checked={values.runDays.includes(day)}
                  disabled={disabled}
                  aria-invalid={hasError('days') || undefined}
                  aria-describedby={fieldDescribedBy(hasError('days'))}
                  onChange={() =>
                    onChange({ ...values, runDays: toggleWeekday(values.runDays, day) })
                  }
                  className="min-h-11 min-w-11"
                />
                <span>{text.availability.weekdays[day]}</span>
              </label>
            ))}
          </fieldset>
          <p className="text-base text-[var(--foreground)]">
            {formatUiText(text.availability.runsPerWeek, {
              count: String(values.runDays.length),
            })}
          </p>
          <fieldset className="flex flex-col gap-2">
            <legend className={LABEL_CLASS}>{text.availability.strengthDaysLegend}</legend>
            {WEEKDAYS.map((day) => (
              <label
                key={`strength-${day}`}
                className="flex min-h-11 items-center gap-2 text-base text-[var(--foreground)]"
              >
                <input
                  type="checkbox"
                  checked={values.strengthDays.includes(day)}
                  disabled={disabled}
                  aria-invalid={hasError('days') || undefined}
                  aria-describedby={fieldDescribedBy(hasError('days'))}
                  onChange={() =>
                    onChange({
                      ...values,
                      strengthDays: toggleWeekday(values.strengthDays, day),
                    })
                  }
                  className="min-h-11 min-w-11"
                />
                <span>{text.availability.weekdays[day]}</span>
              </label>
            ))}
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
