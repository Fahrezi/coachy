import type { ReactElement } from 'react';

import { formatDuration } from '@coach/shared';

import { useDistanceUnits } from '../app/services';
import { Card } from '../components/ui/card';
import { formatDistanceKm, formatNumber, type DistanceUnits } from '../ui/formatters';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';
import type { GoalInput } from '../onboarding/types';
import type { PlanUpdatePreview } from './types';

const TEXT = UI_TRANSLATION_EN.planUpdate;

export interface StepReviewApplyProps {
  readonly preview: PlanUpdatePreview;
  readonly goal: GoalInput;
  readonly applyError: boolean;
}

function distanceLabel(distance_m: number, units: DistanceUnits): string {
  if (Math.abs(distance_m - 5_000) < 0.5) return TEXT.goal.distanceOptions.fiveK;
  if (Math.abs(distance_m - 10_000) < 0.5) return TEXT.goal.distanceOptions.tenK;
  if (Math.abs(distance_m - 21_097.5) < 0.5) return TEXT.goal.distanceOptions.half;
  if (Math.abs(distance_m - 42_195) < 0.5) return TEXT.goal.distanceOptions.marathon;

  return formatDistanceKm(distance_m, units);
}

export function StepReviewApply({ preview, goal, applyError }: StepReviewApplyProps): ReactElement {
  const units = useDistanceUnits();
  const changed = preview.diff.changedWeeks;

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold text-[var(--foreground)]">{TEXT.review.heading}</h2>
      <p className="text-base text-[var(--muted-foreground)]">{TEXT.review.intro}</p>

      <Card className="flex flex-col gap-2 p-4">
        <p className="text-base text-[var(--foreground)]">
          {formatUiText(TEXT.review.goalSummary, {
            distance: distanceLabel(goal.distance_m, units),
            time: formatDuration(goal.time_s),
            date: goal.raceDate,
          })}
        </p>
        <p className="text-sm text-[var(--muted-foreground)]">
          {formatUiText(TEXT.review.currentSummary, {
            vdot: formatNumber(preview.fitness.baseline.vdot, 1),
            label: TEXT.requirements.labels[preview.fitness.feasibility.label],
          })}
        </p>
        {goal.bGoalTimeS === undefined ? null : (
          <p className="text-sm text-[var(--muted-foreground)]">
            {formatUiText(TEXT.review.backupGoalLine, { time: formatDuration(goal.bGoalTimeS) })}
          </p>
        )}
        <p className="text-sm text-[var(--muted-foreground)]">
          {formatUiText(TEXT.review.futureWeeks, { count: String(changed.length) })}
        </p>
        <p className="text-sm text-[var(--muted-foreground)]">{TEXT.review.frozenNote}</p>
      </Card>

      {changed.length === 0 ? (
        <p className="text-base text-[var(--muted-foreground)]">{TEXT.review.noChanges}</p>
      ) : (
        <Card className="flex flex-col gap-2 p-4">
          <h3 className="text-base font-semibold text-[var(--foreground)]">
            {TEXT.review.changeListHeading}
          </h3>
          <ul className="flex flex-col gap-2 text-sm text-[var(--muted-foreground)]">
            {changed.map((week) => (
              <li key={week.weekNo} className="flex flex-col gap-1">
                <span>
                  {week.sessions.length > 0
                    ? formatUiText(TEXT.review.changedWeek, {
                        week: String(week.weekNo),
                        count: String(week.sessions.length),
                      })
                    : formatUiText(TEXT.review.changedWeekNoSessions, {
                        week: String(week.weekNo),
                      })}
                </span>
                {week.sessions.map((session) => (
                  <span key={session.sessionId} className="pl-3">
                    {session.change === 'added' && session.after !== null
                      ? formatUiText(TEXT.review.sessionAdded, {
                          date: session.after.date,
                          title: session.after.title,
                          distance: formatDistanceKm(session.after.plannedDistanceM, units),
                        })
                      : session.change === 'removed' && session.before !== null
                        ? formatUiText(TEXT.review.sessionRemoved, {
                            date: session.before.date,
                            title: session.before.title,
                            distance: formatDistanceKm(session.before.plannedDistanceM, units),
                          })
                        : session.change === 'changed' && session.after !== null
                          ? formatUiText(TEXT.review.sessionChanged, {
                              date: session.after.date,
                              title: session.after.title,
                              fields: session.changedFields.join(', '),
                            })
                          : null}
                  </span>
                ))}
              </li>
            ))}
          </ul>
        </Card>
      )}

      {applyError ? (
        <p role="alert" className="text-base text-[var(--destructive)]">
          {TEXT.review.applyError}
        </p>
      ) : null}
    </section>
  );
}
