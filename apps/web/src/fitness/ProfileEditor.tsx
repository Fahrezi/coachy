import type { ChangeEvent, ReactElement } from 'react';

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
}

const INPUT_CLASS =
  'min-h-11 w-full rounded border border-slate-300 bg-white px-3 text-base text-slate-900 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100';
const LABEL_CLASS = 'text-base font-medium text-slate-800 dark:text-slate-200';
const SECONDARY_BUTTON_CLASS =
  'min-h-11 rounded border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 disabled:opacity-60 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800';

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
}: {
  readonly errors: readonly ProfileError[];
}): ReactElement | null {
  if (errors.length === 0) {
    return null;
  }

  return (
    <ul role="alert" className="flex flex-col gap-1 text-base text-amber-800 dark:text-amber-300">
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
}: ProfileEditorProps): ReactElement {
  const text = UI_TRANSLATION_EN.onboarding;
  const showFitness = mode === 'fitness' || mode === 'full';
  const showAvailability = mode === 'availability' || mode === 'full';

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
    <div className="flex flex-col gap-4">
      {showFitness ? (
        <>
          <section className="flex flex-col gap-2">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {text.fitness.resultsHeading}
            </h3>
            <p className="text-sm text-slate-700 dark:text-slate-300">{text.fitness.resultsHint}</p>
            {values.results.map((row, index) => (
              <fieldset
                key={index}
                className="flex flex-col gap-2 rounded border border-slate-200 p-3 dark:border-slate-700"
              >
                <legend className="px-1 text-sm font-semibold text-slate-800 dark:text-slate-200">
                  {formatUiText(text.fitness.resultNumber, { index: String(index + 1) })}
                </legend>
                <label htmlFor={`${idPrefix}-result-${index}-distance`} className={LABEL_CLASS}>
                  {text.fitness.resultDistanceLabel}
                </label>
                <input
                  id={`${idPrefix}-result-${index}-distance`}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  disabled={disabled}
                  value={row.distance}
                  onChange={(event: ChangeEvent<HTMLInputElement>) =>
                    updateResult(index, { distance: event.target.value })
                  }
                  className={INPUT_CLASS}
                />
                <label htmlFor={`${idPrefix}-result-${index}-time`} className={LABEL_CLASS}>
                  {text.fitness.resultTimeLabel}
                </label>
                <input
                  id={`${idPrefix}-result-${index}-time`}
                  type="time"
                  step={1}
                  disabled={disabled}
                  value={row.time}
                  onChange={(event: ChangeEvent<HTMLInputElement>) =>
                    updateResult(index, { time: event.target.value })
                  }
                  className={INPUT_CLASS}
                />
                <label htmlFor={`${idPrefix}-result-${index}-date`} className={LABEL_CLASS}>
                  {text.fitness.resultDateLabel}
                </label>
                <input
                  id={`${idPrefix}-result-${index}-date`}
                  type="date"
                  disabled={disabled}
                  value={row.date}
                  onChange={(event: ChangeEvent<HTMLInputElement>) =>
                    updateResult(index, { date: event.target.value })
                  }
                  className={INPUT_CLASS}
                />
                <label className="flex min-h-11 items-center gap-2 text-base text-slate-800 dark:text-slate-200">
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
                  <button
                    type="button"
                    disabled={disabled || values.results.length <= 1}
                    onClick={() => removeResult(index)}
                    className={SECONDARY_BUTTON_CLASS}
                  >
                    {formatUiText(text.fitness.removeResult, { index: String(index + 1) })}
                  </button>
                </div>
              </fieldset>
            ))}
            <div>
              <button
                type="button"
                disabled={disabled}
                onClick={addResult}
                className={SECONDARY_BUTTON_CLASS}
              >
                {text.fitness.addResult}
              </button>
            </div>
          </section>

          <div className="flex flex-col gap-2">
            <label htmlFor={`${idPrefix}-longest-run`} className={LABEL_CLASS}>
              {text.fitness.longestRunLabel}
            </label>
            <input
              id={`${idPrefix}-longest-run`}
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              disabled={disabled}
              value={values.longestRecentRunKm}
              onChange={(event) => onChange({ ...values, longestRecentRunKm: event.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor={`${idPrefix}-weekly-km`} className={LABEL_CLASS}>
              {text.fitness.weeklyKmLabel}
            </label>
            <input
              id={`${idPrefix}-weekly-km`}
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              disabled={disabled}
              value={values.avgWeeklyKm4w}
              onChange={(event) => onChange({ ...values, avgWeeklyKm4w: event.target.value })}
              className={INPUT_CLASS}
            />
          </div>

          <div className="flex flex-col gap-2">
            <label htmlFor={`${idPrefix}-experience-years`} className={LABEL_CLASS}>
              {text.fitness.experienceYearsLabel}
            </label>
            <input
              id={`${idPrefix}-experience-years`}
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              disabled={disabled}
              value={values.experienceYears}
              onChange={(event) => onChange({ ...values, experienceYears: event.target.value })}
              className={INPUT_CLASS}
            />
            <label htmlFor={`${idPrefix}-experience-months`} className={LABEL_CLASS}>
              {text.fitness.experienceMonthsLabel}
            </label>
            <input
              id={`${idPrefix}-experience-months`}
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              disabled={disabled}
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
            <input
              id={`${idPrefix}-resting-hr`}
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              disabled={disabled}
              value={values.restingHr}
              onChange={(event) => onChange({ ...values, restingHr: event.target.value })}
              className={INPUT_CLASS}
            />
            <label htmlFor={`${idPrefix}-max-hr`} className={LABEL_CLASS}>
              {text.fitness.maxHrLabel}
            </label>
            <input
              id={`${idPrefix}-max-hr`}
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              disabled={disabled}
              value={values.maxHr}
              onChange={(event) => onChange({ ...values, maxHr: event.target.value })}
              className={INPUT_CLASS}
            />
            <label htmlFor={`${idPrefix}-age`} className={LABEL_CLASS}>
              {text.fitness.ageLabel}
            </label>
            <input
              id={`${idPrefix}-age`}
              type="number"
              inputMode="numeric"
              min="0"
              step="1"
              disabled={disabled}
              value={values.age}
              onChange={(event) => onChange({ ...values, age: event.target.value })}
              className={INPUT_CLASS}
            />
          </div>
        </>
      ) : null}

      {showAvailability ? (
        <section className="flex flex-col gap-3">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            {text.availability.heading}
          </h3>
          <p className="text-sm text-slate-700 dark:text-slate-300">{text.availability.intro}</p>
          <fieldset className="flex flex-col gap-2">
            <legend className={LABEL_CLASS}>{text.availability.runDaysLegend}</legend>
            {WEEKDAYS.map((day) => (
              <label
                key={`run-${day}`}
                className="flex min-h-11 items-center gap-2 text-base text-slate-800 dark:text-slate-200"
              >
                <input
                  type="checkbox"
                  checked={values.runDays.includes(day)}
                  disabled={disabled}
                  onChange={() =>
                    onChange({ ...values, runDays: toggleWeekday(values.runDays, day) })
                  }
                  className="min-h-11 min-w-11"
                />
                <span>{text.availability.weekdays[day]}</span>
              </label>
            ))}
          </fieldset>
          <p className="text-base text-slate-800 dark:text-slate-200">
            {formatUiText(text.availability.runsPerWeek, {
              count: String(values.runDays.length),
            })}
          </p>
          <fieldset className="flex flex-col gap-2">
            <legend className={LABEL_CLASS}>{text.availability.strengthDaysLegend}</legend>
            {WEEKDAYS.map((day) => (
              <label
                key={`strength-${day}`}
                className="flex min-h-11 items-center gap-2 text-base text-slate-800 dark:text-slate-200"
              >
                <input
                  type="checkbox"
                  checked={values.strengthDays.includes(day)}
                  disabled={disabled}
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
