import type { ReactElement } from 'react';

import type { Plan, Weekday } from '@coach/shared';
import type { PlanWarning } from '../../../../packages/planner/src/index';

import { formatNumber } from '../ui/formatters';
import { UI_TRANSLATION_EN, formatUiText } from '../ui/translation';

const CALENDAR_DAYS: readonly Weekday[] = Object.freeze([
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat',
  'sun',
]);

/** The calendar view: weeks × weekdays with the session titles (REQ-F02-7). */
export function PlanCalendar({ plan }: { readonly plan: Plan }): ReactElement {
  const text = UI_TRANSLATION_EN.onboarding.preview;

  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-base font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
        {text.calendarHeading}
      </h3>
      <div className="overflow-x-auto">
        <table className="min-w-full border-collapse text-left text-sm text-[var(--foreground)] dark:text-[var(--foreground)]">
          <caption className="pb-1 text-left text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
            {text.calendarCaption}
          </caption>
          <thead>
            <tr>
              <th scope="col">{text.weekColumn} </th>
              {CALENDAR_DAYS.map((day) => (
                <th key={day} scope="col">
                  {text.weekdays[day]}{' '}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {plan.weeks.map((week) => (
              <tr key={week.weekNo}>
                <th scope="row">{formatUiText(text.weekCell, { week: String(week.weekNo) })} </th>
                {CALENDAR_DAYS.map((day) => (
                  <td key={day} className="border border-[var(--border)] p-1 align-top">
                    {week.sessions
                      .filter((session) => session.day === day)
                      .map((session) => (
                        <div key={session.id}>{session.title}</div>
                      ))}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

/** The week list: week number, phase, planned km, recovery marker and sessions (REQ-F02-7). */
export function PlanWeekList({ plan }: { readonly plan: Plan }): ReactElement {
  const text = UI_TRANSLATION_EN.onboarding.preview;

  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-base font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
        {text.weekListHeading}
      </h3>
      <ol className="flex flex-col gap-3">
        {plan.weeks.map((week) => (
          <li
            key={week.weekNo}
            className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] flex flex-col gap-1 p-3 text-base"
          >
            <p className="font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
              {formatUiText(text.weekHeading, { week: String(week.weekNo) })}{' '}
            </p>
            <dl className="flex flex-col gap-1">
              <dt className="font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
                {text.phaseLabel}
              </dt>{' '}
              <dd className="text-[var(--foreground)] dark:text-[var(--foreground)]">
                {week.phase}
              </dd>{' '}
              <dt className="font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
                {text.plannedKmLabel}
              </dt>{' '}
              <dd className="text-[var(--foreground)] dark:text-[var(--foreground)]">
                {formatNumber(week.plannedKm, 1)}
              </dd>{' '}
              <dt className="font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
                {text.recoveryLabel}
              </dt>{' '}
              <dd className="text-[var(--foreground)] dark:text-[var(--foreground)]">
                {week.isRecovery ? text.recoveryLabel : text.normalLabel}
              </dd>{' '}
              <dt className="font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
                {text.sessionsLabel}
              </dt>{' '}
              <dd className="text-[var(--foreground)] dark:text-[var(--foreground)]">
                {week.sessions.length === 0 ? (
                  text.sessionsNone
                ) : (
                  <ul className="flex flex-col gap-1">
                    {week.sessions.map((session) => (
                      <li key={session.id}>
                        {session.title} ({session.day} {session.date})
                        {session.targets.length === 0
                          ? ''
                          : ` — ${text.targetLabel}: ${session.targets
                              .map((target) => target.label)
                              .join(', ')}`}
                      </li>
                    ))}
                  </ul>
                )}
              </dd>
            </dl>
          </li>
        ))}
      </ol>
    </section>
  );
}

/** The planner warnings, shown with their week when present (REQ-F02-7). */
export function PlanWarnings({
  warnings,
}: {
  readonly warnings: readonly PlanWarning[];
}): ReactElement | null {
  if (warnings.length === 0) {
    return null;
  }

  const text = UI_TRANSLATION_EN.onboarding.preview;

  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-base font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
        {text.warningsHeading}
      </h3>
      <ul className="list-disc pl-5 text-base text-[var(--warning)] text-[var(--warning)]">
        {warnings.map((warning, index) => (
          <li key={`${warning.code}:${index}`}>
            {warning.weekNo === undefined
              ? formatUiText(text.warningLineNoWeek, { message: warning.message })
              : formatUiText(text.warningLine, {
                  week: String(warning.weekNo),
                  message: warning.message,
                })}
          </li>
        ))}
      </ul>
    </section>
  );
}
