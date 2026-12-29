import type { ReactElement } from 'react';

import type { Plan } from '@coach/shared';

import { useDistanceUnits } from '../app/services';
import { Button } from '../components/ui/button';
import { formatDistanceKm } from '../ui/formatters';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';

/**
 * Home upcoming sessions (Phase 13 Task 8): the next three future planned sessions, ordered by
 * date (then id), each with the quick Edit action. Today and past sessions are excluded, and the
 * whole section hides when there is no future session.
 */
const TEXT = UI_TRANSLATION_EN;
const MAX_UPCOMING = 3;

export interface UpcomingSessionsProps {
  readonly plan: Plan | null;
  readonly todayLocalDate: string;
  readonly onEdit: (sessionId: string) => void;
}

export function UpcomingSessions({
  plan,
  todayLocalDate,
  onEdit,
}: UpcomingSessionsProps): ReactElement | null {
  const units = useDistanceUnits();

  if (plan === null) {
    return null;
  }

  const upcoming = plan.weeks
    .flatMap((week) => week.sessions)
    .filter((session) => session.date > todayLocalDate)
    .slice()
    .sort((left, right) =>
      left.date === right.date
        ? left.id.localeCompare(right.id)
        : left.date.localeCompare(right.date),
    )
    .slice(0, MAX_UPCOMING);

  if (upcoming.length === 0) {
    return null;
  }

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xl font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
        {TEXT.dashboard.upcomingHeading}
      </h2>
      <ul className="flex flex-col gap-2">
        {upcoming.map((session) => (
          <li
            key={session.id}
            className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] flex flex-wrap items-center justify-between gap-2 p-3"
          >
            <div className="flex flex-col gap-1">
              <p className="text-base font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
                {formatUiText(TEXT.dashboard.upcomingLine, {
                  date: session.date,
                  title: session.title,
                })}
              </p>
              <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
                {formatUiText(TEXT.dashboard.sessionDistance, {
                  distance: formatDistanceKm(session.plannedDistanceM, units),
                })}
              </p>
            </div>
            <Button
              variant="secondary"
              onClick={() => {
                onEdit(session.id);
              }}
            >
              {TEXT.dashboard.upcomingEditAction}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  );
}
