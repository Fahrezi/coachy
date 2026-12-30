import { CalendarDays } from 'lucide-react';
import type { ReactElement } from 'react';

import { mondayOfWeek, type Plan, type PlannedSession } from '@coach/shared';

import { Button } from '../components/ui/button';
import { cn } from '../lib/utils';
import { addDaysLocalDate } from '../onboarding/dates';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';

const TEXT = UI_TRANSLATION_EN;
const WEEKDAY_KEYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

const SLOT_HINTS: Readonly<Record<PlannedSession['slot'], string>> = {
  quality: TEXT.dashboard.weekStripHintQuality,
  long: TEXT.dashboard.weekStripHintLong,
  strength: TEXT.dashboard.weekStripHintStrength,
};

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

/** Short session hint per date (first session's slot, plus a count when more than one). */
function sessionHints(plan: Plan | null): ReadonlyMap<string, string> {
  const byDate = new Map<string, PlannedSession[]>();

  if (plan === null) {
    return new Map();
  }

  for (const week of plan.weeks) {
    for (const session of week.sessions) {
      const bucket = byDate.get(session.date);

      if (bucket === undefined) {
        byDate.set(session.date, [session]);
      } else {
        bucket.push(session);
      }
    }
  }

  const hints = new Map<string, string>();

  for (const [date, sessions] of byDate) {
    const ordered = [...sessions].sort((left, right) => left.id.localeCompare(right.id));
    const first = ordered[0];

    if (first === undefined) {
      continue;
    }

    const label = SLOT_HINTS[first.slot];

    hints.set(date, ordered.length > 1 ? `${label} +${String(ordered.length - 1)}` : label);
  }

  return hints;
}

/** Dusk "strip of nights": one slim day column per date, the bar height a session load. */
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
  const hints = sessionHints(plan);

  return (
    <section aria-label={TEXT.dashboard.weekStripLabel} className="flex flex-col gap-2">
      <h2 className="flex items-center gap-2 text-lg font-semibold text-[var(--foreground)]">
        <CalendarDays aria-hidden="true" className="h-4 w-4 text-[var(--muted-foreground)]" />
        {TEXT.dashboard.weekStripHeading}
      </h2>
      <ul className="grid grid-cols-7 gap-0.5 sm:gap-1">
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
              <Button
                variant="outline"
                aria-label={accessibleLabel}
                aria-pressed={isSelected}
                aria-current={isToday ? 'date' : undefined}
                onClick={() => {
                  onSelectDate(date);
                }}
                className={cn(
                  'flex min-h-11 w-full min-w-0 flex-col items-center justify-center gap-1 rounded-[var(--radius-sm)] px-0.5 py-1.5 text-center sm:px-1',
                  isSelected
                    ? 'border-[var(--primary-strong)] bg-[var(--accent)] text-[var(--accent-foreground)]'
                    : 'border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)]',
                  isToday && !isSelected ? 'border-[var(--warning-border)]' : '',
                )}
              >
                <span className="text-xs text-[var(--muted-foreground)]">
                  {TEXT.dashboard.weekdays[weekdayKey]}
                </span>
                <span className="text-sm font-semibold tabular-nums">{date.slice(8, 10)}</span>
                <span
                  aria-hidden="true"
                  className="flex h-5 w-full flex-col items-center justify-end gap-0.5"
                >
                  {isToday ? <span className="h-1 w-1 rounded-full bg-[var(--warning)]" /> : null}
                  <span
                    className={cn(
                      'w-1.5 rounded-full',
                      count > 1 ? 'h-3.5' : count === 1 ? 'h-2.5' : 'h-0.5',
                      count > 0 ? 'bg-[var(--primary)]' : 'bg-[var(--border)]',
                    )}
                  />
                </span>
                <span
                  aria-hidden="true"
                  className={cn(
                    'min-h-4 text-xs leading-4',
                    count > 0 ? 'text-[var(--muted-foreground)]' : 'text-transparent',
                  )}
                >
                  {hints.get(date) ?? '\u00a0'}
                </span>
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
