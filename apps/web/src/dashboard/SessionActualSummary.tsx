import type { ReactElement } from 'react';

import {
  formatDuration,
  paceSecPerKm,
  type Activity,
  type Plan,
  type PlannedSession,
} from '@coach/shared';

import { matchActivities } from '../import/match';
import { formatPace } from '../ui/formatters';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';

/**
 * Home actual-vs-planned summary (Phase 13 Task 8).
 *
 * Lists completed planned sessions that carry a linked/matched activity and a planned pace
 * target: actual moving time, actual average pace, planned pace and the faster/slower/on-target
 * delta. Presentation only; status and matching come from the shared `matchActivities` oracle.
 * Sessions without a planned pace target or without usable actual data are hidden, and the whole
 * section hides when nothing qualifies.
 */
const TEXT = UI_TRANSLATION_EN;

/** Paces within ±5 s/km of the target read as on target. */
export const ON_TARGET_TOLERANCE_S = 5;

export interface SessionActualSummaryProps {
  readonly plan: Plan | null;
  readonly activities: readonly Activity[];
  readonly todayLocalDate: string;
}

interface ActualRow {
  readonly id: string;
  readonly date: string;
  readonly title: string;
  readonly actualDurationS: number;
  readonly actualPace: number;
  readonly plannedPace: number;
  readonly delta: number;
}

function plannedTargetPace(session: PlannedSession): number | null {
  const target = session.targets.find((item) => item.paceSecPerKm !== null);

  return target?.paceSecPerKm ?? null;
}

function buildRows(
  plan: Plan | null,
  activities: readonly Activity[],
  todayLocalDate: string,
): readonly ActualRow[] {
  if (plan === null) {
    return [];
  }

  const sessionsById = new Map<string, PlannedSession>();

  for (const week of plan.weeks) {
    for (const session of week.sessions) {
      sessionsById.set(session.id, session);
    }
  }

  const activitiesById = new Map<string, Activity>();

  for (const activity of activities) {
    if (activity.deletedAt === null) {
      activitiesById.set(activity.id, activity);
    }
  }

  const rows: ActualRow[] = [];

  for (const match of matchActivities({ plan, activities, today: todayLocalDate })) {
    if (match.activityIds.length === 0) {
      continue;
    }

    const session = sessionsById.get(match.plannedSessionId);

    if (session === undefined) {
      continue;
    }

    const plannedPace = plannedTargetPace(session);

    if (plannedPace === null) {
      continue;
    }

    let distanceM = 0;
    let durationS = 0;

    for (const id of match.activityIds) {
      const activity = activitiesById.get(id);

      if (activity === undefined) {
        continue;
      }

      distanceM += activity.distanceM;
      durationS += activity.movingTimeS;
    }

    if (distanceM <= 0 || durationS <= 0) {
      continue;
    }

    let actualPace: number;

    try {
      actualPace = paceSecPerKm(distanceM, durationS);
    } catch {
      continue;
    }

    rows.push({
      id: session.id,
      date: session.date,
      title: session.title,
      actualDurationS: durationS,
      actualPace,
      plannedPace,
      delta: actualPace - plannedPace,
    });
  }

  return rows.sort((left, right) =>
    left.date === right.date
      ? left.id.localeCompare(right.id)
      : right.date.localeCompare(left.date),
  );
}

function deltaText(delta: number): string {
  if (delta <= -ON_TARGET_TOLERANCE_S) {
    return formatUiText(TEXT.dashboard.deltaFaster, { seconds: String(Math.abs(delta)) });
  }

  if (delta >= ON_TARGET_TOLERANCE_S) {
    return formatUiText(TEXT.dashboard.deltaSlower, { seconds: String(delta) });
  }

  return TEXT.dashboard.deltaOnTarget;
}

export function SessionActualSummary({
  plan,
  activities,
  todayLocalDate,
}: SessionActualSummaryProps): ReactElement | null {
  const rows = buildRows(plan, activities, todayLocalDate);

  if (rows.length === 0) {
    return null;
  }

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xl font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
        {TEXT.dashboard.actualSummaryHeading}
      </h2>
      <ul className="flex flex-col gap-2">
        {rows.map((row) => (
          <li
            key={row.id}
            className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] flex flex-col gap-1 p-3"
          >
            <p className="text-sm text-[var(--foreground)] dark:text-[var(--foreground)]">
              {formatUiText(TEXT.dashboard.actualSummaryLine, {
                title: row.title,
                actualDuration: formatDuration(row.actualDurationS),
                actualPace: formatPace(row.actualPace),
                plannedPace: formatPace(row.plannedPace),
                delta: deltaText(row.delta),
              })}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
