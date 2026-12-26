import type { ReactElement } from 'react';

import type { PlanDiff, SessionDiff, WeekDiff } from '../../../../packages/planner/src/index';

import { formatNumber, formatPace } from '../ui/formatters';
import { UI_TRANSLATION_EN, formatUiText } from '../ui/translation';

/** One before → after line of the re-baseline preview (REQ-F02-10). */
export interface DiffLine {
  readonly weekNo: number;
  readonly session: string;
  readonly field: string;
  readonly before: string;
  readonly after: string;
}

function readField(record: unknown, field: string): unknown {
  if (record === null || typeof record !== 'object') {
    return null;
  }

  return (record as Record<string, unknown>)[field];
}

function fieldLabel(field: string): string {
  const labels: Readonly<Record<string, string>> = UI_TRANSLATION_EN.fitness.diffFields;

  return labels[field] ?? field;
}

function describeValue(field: string, value: unknown): string {
  const text = UI_TRANSLATION_EN.fitness;

  if (value === null || value === undefined) {
    return text.notSet;
  }

  if (field === 'targets') {
    if (!Array.isArray(value)) {
      return text.notSet;
    }

    return value
      .map((target) => {
        if (target === null || typeof target !== 'object') {
          return '';
        }

        const record = target as Record<string, unknown>;
        const label = typeof record.label === 'string' ? record.label : '';
        const pace = typeof record.paceSecPerKm === 'number' ? record.paceSecPerKm : null;

        return pace === null ? label : `${label} ${formatPace(pace)}`;
      })
      .filter((part) => part !== '')
      .join(', ');
  }

  if (field === 'plannedDistanceM' && typeof value === 'number') {
    return `${formatNumber(value / 1000, 1)} km`;
  }

  if (field === 'plannedKm' && typeof value === 'number') {
    return formatNumber(value, 1);
  }

  if (field === 'isRecovery' && typeof value === 'boolean') {
    return value ? text.recovery : text.normal;
  }

  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }

  return text.notSet;
}

function sessionLabel(session: SessionDiff): string {
  return `${session.sessionId} (${session.day})`;
}

/** Turn a `PlanDiff` into the before → after lines the screen renders (REQ-F02-10). */
export function diffToLines(diff: PlanDiff): DiffLine[] {
  const lines: DiffLine[] = [];

  for (const week of diff.changedWeeks) {
    lines.push(...weekLines(week));
  }

  return lines;
}

function weekLines(week: WeekDiff): DiffLine[] {
  const lines: DiffLine[] = [];

  for (const field of week.changedFields) {
    lines.push({
      weekNo: week.weekNo,
      session: UI_TRANSLATION_EN.fitness.diffWeekOnly,
      field: fieldLabel(field),
      before: describeValue(field, readField(week.before, field)),
      after: describeValue(field, readField(week.after, field)),
    });
  }

  for (const session of week.sessions) {
    for (const field of session.changedFields) {
      lines.push({
        weekNo: week.weekNo,
        session: sessionLabel(session),
        field: fieldLabel(field),
        before: describeValue(field, readField(session.before, field)),
        after: describeValue(field, readField(session.after, field)),
      });
    }
  }

  return lines;
}

export function RebaselineDiff({ diff }: { readonly diff: PlanDiff }): ReactElement {
  const text = UI_TRANSLATION_EN.fitness;
  const lines = diffToLines(diff);

  if (diff.identical || lines.length === 0) {
    return (
      <p className="text-base text-[var(--foreground)] dark:text-[var(--foreground)]">
        {text.previewIdentical}
      </p>
    );
  }

  return (
    <ul className="flex list-disc flex-col gap-1 pl-5 text-base text-[var(--foreground)] dark:text-[var(--foreground)]">
      {lines.map((line, index) => (
        <li key={`${line.weekNo}:${line.session}:${line.field}:${index}`}>
          {formatUiText(text.diffItem, {
            week: String(line.weekNo),
            session: line.session,
            field: line.field,
            before: line.before,
            after: line.after,
          })}
        </li>
      ))}
    </ul>
  );
}
