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

/** The Home week strip: seven equal day cells, today accented, session days dotted. */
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
    <section aria-label={TEXT.dashboard.weekStripLabel} className="flex flex-col gap-3">
      <h2 className="text-[length:var(--font-size-body)] font-bold leading-tight text-[var(--foreground)]">
        {TEXT.dashboard.weekStripHeading}
      </h2>
      <ul className="grid grid-cols-7 gap-0.5">
        {dates.map((date, index) => {
          const weekdayKey = WEEKDAY_KEYS[index] ?? 'mon';
          const dayLabel = `${TEXT.dashboard.weekdays[weekdayKey]} ${date.slice(8, 10)}`;
          const count = counts.get(date) ?? 0;
          const isToday = date === todayLocalDate;
          const isSelected = date === selectedDate;
          const isPast = date < todayLocalDate;
          const hint = hints.get(date);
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
                variant="ghost"
                aria-label={accessibleLabel}
                aria-pressed={isSelected}
                aria-current={isToday ? 'date' : undefined}
                onClick={() => {
                  onSelectDate(date);
                }}
                className={cn(
                  'flex h-[4.25rem] min-h-11 w-full min-w-0 flex-col items-center justify-center gap-1 rounded-[var(--radius-option)] border-2 px-0.5 py-1.5 text-center transition-[background-color,border-color,color,transform] duration-[var(--dur-short)] ease-[var(--ease-out)] active:scale-[0.97] motion-reduce:transform-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]',
                  isToday
                    ? 'border-transparent bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent)]'
                    : isSelected
                      ? 'border-[var(--accent)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--card)]'
                      : isPast
                        ? 'border-transparent bg-[var(--card)] text-[var(--muted-foreground)] hover:bg-[var(--muted)]'
                        : 'border-transparent bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)]',
                )}
              >
                <span className="text-[0.75rem] font-medium leading-none">
                  {TEXT.dashboard.weekdays[weekdayKey]}
                </span>
                <span className="text-[length:var(--font-size-body)] font-bold leading-none tabular-nums">
                  {date.slice(8, 10)}
                </span>
                {count > 0 ? (
                  <span
                    aria-hidden="true"
                    className="mt-0.5 h-1.5 w-1.5 rounded-full bg-current opacity-70"
                  />
                ) : null}
                {hint === undefined ? null : <span className="sr-only">{hint}</span>}
              </Button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
