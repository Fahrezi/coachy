import type { ReactElement } from 'react';

import type { Activity, Plan, PlanWeek } from '@coach/shared';

import { useDistanceUnits } from '../app/services';
import { matchActivities } from '../import/match';
import { addDaysLocalDate } from '../onboarding/dates';
import { formatDistanceKm, formatFriendlyDate } from '../ui/formatters';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';

/**
 * Home "This week vs plan" summary (UI/UX Phase B carryover).
 *
 * One compact card for the week containing today: how many planned sessions are done and how
 * much distance is recorded against the week's planned volume. Derived on read from the same
 * `matchActivities` oracle as every other status; nothing is written and no number is invented.
 */
const TEXT = UI_TRANSLATION_EN;

export interface WeekPlanSummaryProps {
  readonly plan: Plan | null;
  readonly activities: readonly Activity[];
  readonly todayLocalDate: string;
}

function weekContaining(plan: Plan, today: string): PlanWeek | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) {
    return null;
  }

  return (
    plan.weeks.find(
      (week) => today >= week.startDate && today <= addDaysLocalDate(week.startDate, 6),
    ) ?? null
  );
}

export function WeekPlanSummary({
  plan,
  activities,
  todayLocalDate,
}: WeekPlanSummaryProps): ReactElement | null {
  const units = useDistanceUnits();

  if (plan === null) {
    return null;
  }

  const week = weekContaining(plan, todayLocalDate);

  if (week === null) {
    return null;
  }

  const weekEnd = addDaysLocalDate(week.startDate, 6);
  const matches = matchActivities({ plan, activities, today: todayLocalDate }).filter(
    (match) => match.weekNo === week.weekNo,
  );
  const done = matches.filter((match) => match.status === 'done').length;
  const partial = matches.filter((match) => match.status === 'partial').length;
  const actualDistanceM = activities
    .filter(
      (activity) =>
        activity.deletedAt === null &&
        activity.localDate >= week.startDate &&
        activity.localDate <= weekEnd,
    )
    .reduce((sum, activity) => sum + activity.distanceM, 0);
  const plannedDistanceM = Math.round(week.plannedKm * 1000);

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xl font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
        {TEXT.dashboard.weekSummaryHeading}
      </h2>
      <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] flex flex-col gap-1 p-3 text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
        <p>
          {formatUiText(TEXT.dashboard.weekSummaryRange, {
            start: formatFriendlyDate(week.startDate),
            end: formatFriendlyDate(weekEnd),
          })}
        </p>
        <p>
          {formatUiText(TEXT.dashboard.weekSummarySessions, {
            done: String(done),
            partial: String(partial),
            planned: String(week.sessions.length),
          })}
        </p>
        <p>
          {formatUiText(TEXT.dashboard.weekSummaryDistance, {
            actual: formatDistanceKm(actualDistanceM, units),
            planned: formatDistanceKm(plannedDistanceM, units),
          })}
        </p>
        {done + partial === 0 && actualDistanceM === 0 ? (
          <p>{TEXT.dashboard.weekSummaryEmpty}</p>
        ) : null}
      </div>
    </section>
  );
}
