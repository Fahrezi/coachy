import { INSIGHTS_CONFIG, summarizeActuals, type SessionActual } from '@coach/fitness';
import { formatDuration, type Activity, type Plan } from '@coach/shared';
import type { ReactElement } from 'react';

import { useDistanceUnits } from '../app/services';
import { formatDistanceKm, formatPace } from '../ui/formatters';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';

/**
 * Home actual-vs-planned summary (Phase 13 Task 8, reworked in UI/UX Phase B carryover).
 *
 * Reads the same `summarizeActuals` definition as the expected-times card's actual average
 * (`@coach/fitness`) so both screens agree on which completed sessions count. Every completed
 * planned run session is shown: sessions with a planned pace target compare actual vs planned
 * with the faster/slower/on-target delta, and sessions without one are shown honestly instead
 * of being silently dropped. The section hides only when no completed session exists.
 */
const TEXT = UI_TRANSLATION_EN;

/** Paces within ±5 s/km of the target read as on target (`INSIGHTS_CONFIG.onTargetToleranceSecPerKm`). */
export const ON_TARGET_TOLERANCE_S = INSIGHTS_CONFIG.onTargetToleranceSecPerKm;

export interface SessionActualSummaryProps {
  readonly plan: Plan | null;
  readonly activities: readonly Activity[];
  readonly todayLocalDate: string;
}

function deltaText(session: SessionActual): string {
  if (session.plannedPaceSecPerKm === null || session.paceDeltaSecPerKm === null) {
    return '';
  }

  const delta = session.paceDeltaSecPerKm;

  if (session.status === 'faster') {
    return formatUiText(TEXT.dashboard.deltaFaster, {
      seconds: String(Math.round(Math.abs(delta))),
    });
  }

  if (session.status === 'slower') {
    return formatUiText(TEXT.dashboard.deltaSlower, { seconds: String(Math.round(delta)) });
  }

  return TEXT.dashboard.deltaOnTarget;
}

function orderedSessions(sessions: readonly SessionActual[]): readonly SessionActual[] {
  return [...sessions].sort((left, right) =>
    left.date === right.date
      ? right.sessionId.localeCompare(left.sessionId)
      : right.date.localeCompare(left.date),
  );
}

export function SessionActualSummary({
  plan,
  activities,
  todayLocalDate,
}: SessionActualSummaryProps): ReactElement | null {
  const units = useDistanceUnits();

  if (plan === null) {
    return null;
  }

  let sessions: readonly SessionActual[];

  try {
    sessions = summarizeActuals({
      plan,
      activities,
      runReviews: [],
      nowLocalDate: todayLocalDate,
    }).sessions;
  } catch {
    return null;
  }

  if (sessions.length === 0) {
    return null;
  }

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xl font-semibold text-[var(--foreground)]">
        {TEXT.dashboard.actualSummaryHeading}
      </h2>
      <ul className="flex flex-col gap-2">
        {orderedSessions(sessions).map((session) => {
          const delta = deltaText(session);

          return (
            <li
              key={session.sessionId}
              className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] flex flex-col gap-1 p-3"
            >
              <p className="text-sm font-medium text-[var(--foreground)]">{session.title}</p>
              <p className="text-sm text-[var(--muted-foreground)]">
                {formatUiText(TEXT.dashboard.actualSummaryDurationLine, {
                  duration: formatDuration(session.actualDurationS),
                })}
              </p>
              <p className="text-sm text-[var(--muted-foreground)]">
                {delta === ''
                  ? formatUiText(TEXT.dashboard.actualSummaryPaceNoTargetLine, {
                      actualPace: formatPace(session.actualPaceSecPerKm),
                    })
                  : formatUiText(TEXT.dashboard.actualSummaryPaceLine, {
                      actualPace: formatPace(session.actualPaceSecPerKm),
                      plannedPace: formatPace(session.plannedPaceSecPerKm ?? 0),
                    })}
              </p>
              {delta === '' ? null : <p className="text-sm text-[var(--foreground)]">{delta}</p>}
              <p className="text-sm text-[var(--muted-foreground)]">
                {formatUiText(TEXT.dashboard.actualSummaryDistanceLine, {
                  actual: formatDistanceKm(session.actualDistanceM, units),
                  planned: formatDistanceKm(session.plannedDistanceM, units),
                })}
              </p>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
