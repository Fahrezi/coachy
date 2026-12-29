import type { ReactElement } from 'react';

import type { Activity, Plan, PlannedSession } from '@coach/shared';

import { useDistanceUnits } from '../app/services';
import { formatPlanLabel } from '../advice/format';
import { matchActivities, type SessionStatus } from '../import/match';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { formatDistanceKm, formatPace } from '../ui/formatters';
import { EmptyLine } from '../ui/states';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';

/**
 * The Home Today/next session card (Phase 13 Task 5).
 *
 * Shows today's planned session, or the next upcoming session when nothing is planned today,
 * with its kind, distance, target paces and derived status. The primary action reads `Complete`
 * until a linked activity exists, then reads `Update` and calls `onEdit`. Presentation only: it
 * writes nothing and derives status through the one shared `matchActivities` oracle.
 */
const TEXT = UI_TRANSLATION_EN;

const STATUS_CLASS: Readonly<Record<SessionStatus, string>> = {
  done: 'border-[var(--success-border)] bg-[var(--success-surface)] text-[var(--success)]',
  partial: 'border-[var(--warning-border)] bg-[var(--warning-surface)] text-[var(--warning)]',
  missed: 'border-[var(--danger-border)] bg-[var(--danger-surface)] text-[var(--danger)]',
  pending: 'border-[var(--border)] bg-[var(--muted)] text-[var(--muted-foreground)]',
};

export interface TodaySessionCardProps {
  readonly plan: Plan | null;
  readonly activities: readonly Activity[];
  readonly todayLocalDate: string;
  readonly onComplete: (sessionId: string) => void;
  readonly onEdit: (sessionId: string) => void;
  readonly heading?: string;
}

function allSessions(plan: Plan | null): readonly PlannedSession[] {
  return plan === null ? [] : plan.weeks.flatMap((week) => week.sessions);
}

function orderedUpcoming(
  sessions: readonly PlannedSession[],
  todayLocalDate: string,
): readonly PlannedSession[] {
  return sessions
    .filter((session) => session.date > todayLocalDate)
    .slice()
    .sort((left, right) =>
      left.date === right.date
        ? left.id.localeCompare(right.id)
        : left.date.localeCompare(right.date),
    );
}

export function TodaySessionCard({
  plan,
  activities,
  todayLocalDate,
  onComplete,
  onEdit,
  heading = TEXT.dashboard.todayHeading,
}: TodaySessionCardProps): ReactElement {
  const units = useDistanceUnits();
  const sessions = allSessions(plan);
  const todaySessions = sessions.filter((session) => session.date === todayLocalDate);
  const upcoming = orderedUpcoming(sessions, todayLocalDate);
  const selected = todaySessions[0] ?? upcoming[0] ?? null;
  const matches = matchActivities({ plan, activities, today: todayLocalDate });
  const match =
    selected === null
      ? null
      : (matches.find((item) => item.plannedSessionId === selected.id) ?? null);
  const status: SessionStatus = match?.status ?? 'pending';
  const completed = selected !== null && (match?.activityIds.length ?? 0) > 0;
  const isToday = selected !== null && selected.date === todayLocalDate;

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xl font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
        {heading}
      </h2>
      {plan === null ? (
        <EmptyLine text={TEXT.dashboard.noPlan} />
      ) : (
        <>
          <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
            {formatUiText(TEXT.dashboard.todayDate, { date: todayLocalDate })}
          </p>
          {todaySessions.length === 0 ? <EmptyLine text={TEXT.dashboard.noSessionToday} /> : null}
          {selected === null ? (
            <EmptyLine text={TEXT.dashboard.noUpcomingSession} />
          ) : (
            <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] flex flex-col gap-2 p-3">
              {isToday ? null : (
                <p className="text-sm font-medium text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
                  {formatUiText(TEXT.dashboard.nextSessionLabel, { date: selected.date })}
                </p>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-base font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
                  {selected.title}
                </p>
                <Badge variant="outline" className={STATUS_CLASS[status]}>
                  {`${TEXT.plan.statusIcons[status]} ${TEXT.plan.statuses[status]}`}
                </Badge>
              </div>
              <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
                {formatUiText(TEXT.dashboard.sessionKind, { kind: selected.kind })}
              </p>
              <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
                {formatUiText(TEXT.dashboard.sessionDistance, {
                  distance: formatDistanceKm(selected.plannedDistanceM, units),
                })}
              </p>
              {selected.targets.length === 0 ? null : (
                <div className="flex flex-col gap-1">
                  <p className="text-sm font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
                    {TEXT.dashboard.targetsHeading}
                  </p>
                  <ul className="flex flex-col gap-1">
                    {selected.targets.map((target, index) => (
                      <li
                        key={`${target.label}-${String(index)}`}
                        className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]"
                      >
                        {target.paceSecPerKm === null
                          ? formatUiText(TEXT.dashboard.targetNoPace, {
                              label: formatPlanLabel(target.label),
                            })
                          : formatUiText(TEXT.dashboard.targetLine, {
                              label: formatPlanLabel(target.label),
                              pace: formatPace(target.paceSecPerKm),
                            })}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <div>
                <Button
                  onClick={() => {
                    if (completed) {
                      onEdit(selected.id);
                    } else {
                      onComplete(selected.id);
                    }
                  }}
                >
                  {completed ? TEXT.dashboard.updateAction : TEXT.dashboard.completeAction}
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
