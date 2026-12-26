import type { ReactElement } from 'react';

import type { Plan, PlannedSession } from '@coach/shared';

import { formatPlanLabel } from '../advice/format';
import { formatDistanceKm, formatPace } from '../ui/formatters';
import { EmptyLine } from '../ui/states';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';

/**
 * The Home "Today" section (REQ-F03-6 a): today's planned session(s) for the local date, each
 * with its title, kind, distance and every target pace with its label (formatted through
 * `ui/formatters`, never recomputed; a token label like `current_race` reads `current race`).
 * No plan is "No plan yet"; a plan with no session on the local date is "No session today".
 */
const TEXT = UI_TRANSLATION_EN;

export interface TodaySectionProps {
  /** The local calendar date of `AppServices.now()` in `AppServices.timeZone`. */
  readonly today: string;
  readonly plan: Plan | null;
  readonly sessions: readonly PlannedSession[];
}

export function TodaySection({ today, plan, sessions }: TodaySectionProps): ReactElement {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xl font-semibold glass-text dark:text-[var(--glass-text)]">
        {TEXT.dashboard.todayHeading}
      </h2>
      {plan === null ? (
        <EmptyLine text={TEXT.dashboard.noPlan} />
      ) : (
        <>
          <p className="text-sm glass-muted dark:text-[var(--glass-text-muted)]">
            {formatUiText(TEXT.dashboard.todayDate, { date: today })}
          </p>
          {sessions.length === 0 ? (
            <EmptyLine text={TEXT.dashboard.noSessionToday} />
          ) : (
            <ul className="flex flex-col gap-3">
              {sessions.map((session) => (
                <li key={session.id} className="glass-card flex flex-col gap-1 p-3">
                  <p className="text-base font-semibold glass-text dark:text-[var(--glass-text)]">
                    {session.title}
                  </p>
                  <p className="text-sm glass-muted dark:text-[var(--glass-text-muted)]">
                    {formatUiText(TEXT.dashboard.sessionKind, { kind: session.kind })}
                  </p>
                  <p className="text-sm glass-muted dark:text-[var(--glass-text-muted)]">
                    {formatUiText(TEXT.dashboard.sessionDistance, {
                      distance: formatDistanceKm(session.plannedDistanceM),
                    })}
                  </p>
                  {session.targets.length === 0 ? null : (
                    <div className="flex flex-col gap-1">
                      <p className="text-sm font-medium glass-text dark:text-[var(--glass-text)]">
                        {TEXT.dashboard.targetsHeading}
                      </p>
                      <ul className="flex flex-col gap-1">
                        {session.targets.map((target, index) => (
                          <li
                            key={`${target.label}-${index}`}
                            className="text-sm glass-muted dark:text-[var(--glass-text-muted)]"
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
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
