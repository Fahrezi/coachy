import type { ReactElement } from 'react';

import { mondayOfWeek, type Plan } from '@coach/shared';

import { cn } from '../lib/utils';
import { addDaysLocalDate } from '../onboarding/dates';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';

const TEXT = UI_TRANSLATION_EN;
const WEEKDAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

export interface WeekStripProps {
  readonly plan: Plan | null;
  readonly todayLocalDate: string;
  readonly selectedDate: string;
  readonly onSelectDate: (date: string) => void;
}

function weekDatesFor(todayLocalDate: string): readonly string[] | null {
  try {
    const monday = mondayOfWeek(todayLocalDate);

    return WEEKDAY_KEYS.map((_, index) => addDaysLocalDate(monday, index));
  } catch {
    return null;
  }
}

function sessionCounts(plan: Plan | null): ReadonlyMap<string, number> {
  const counts = new Map<string, number>();

  if (plan === null) {
    return counts;
  }

  for (const week of plan.weeks) {
    for (const session of week.sessions) {
      counts.set(session.date, (counts.get(session.date) ?? 0) + 1);
    }
  }

  return counts;
}

/** Monday-to-Sunday strip for the week containing today; today is selected on open. */
export function WeekStrip({
  plan,
  todayLocalDate,
  selectedDate,
  onSelectDate,
}: WeekStripProps): ReactElement | null {
  const dates = weekDatesFor(todayLocalDate);

  if (dates === null) {
    return null;
  }

  const counts = sessionCounts(plan);

  return (
    <section aria-label={TEXT.dashboard.weekStripLabel} className="flex flex-col gap-2">
      <h2 className="text-lg font-semibold text-[var(--foreground)]">
        {TEXT.dashboard.weekStripHeading}
      </h2>
      <ul className="grid grid-cols-7 gap-1">
        {dates.map((date, index) => {
          const weekdayKey = WEEKDAY_KEYS[index] ?? 'mon';
          const dayLabel = `${TEXT.dashboard.weekdays[weekdayKey]} ${date.slice(8, 10)}`;
          const count = counts.get(date) ?? 0;
          const isToday = date === todayLocalDate;
          const isSelected = date === selectedDate;
          const accessibleLabel =
            count === 0
              ? formatUiText(TEXT.dashboard.dayRestAria, { day: dayLabel })
              : formatUiText(TEXT.dashboard.daySessionsAria, {
                  day: dayLabel,
                  count: String(count),
                });

          return (
            <li key={date}>
              <button
                type="button"
                aria-label={accessibleLabel}
                aria-pressed={isSelected}
                aria-current={isToday ? 'date' : undefined}
                onClick={() => {
                  onSelectDate(date);
                }}
                className={cn(
                  'flex min-h-11 min-w-11 w-full flex-col items-center justify-center gap-0.5 rounded-md border px-1 py-1 text-center transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]',
                  isSelected
                    ? 'border-[var(--primary-strong)] bg-[var(--accent)] text-[var(--accent-foreground)]'
                    : 'border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)]',
                  isToday && !isSelected ? 'border-[var(--primary-strong)]' : '',
                )}
              >
                <span className="text-[11px] text-[var(--muted-foreground)]">
                  {TEXT.dashboard.weekdays[weekdayKey]}
                </span>
                <span className="text-sm font-semibold">{date.slice(8, 10)}</span>
                <span
                  aria-hidden="true"
                  className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    count > 0 ? 'bg-[var(--primary-strong)]' : 'bg-transparent',
                  )}
                />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
