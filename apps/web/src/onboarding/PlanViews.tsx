import type { ReactElement } from 'react';

import type { Plan, PlannedSession, Weekday } from '@coach/shared';
import type { PlanWarning } from '../../../../packages/planner/src/index';

import { Badge } from '../components/ui/badge';
import { Card } from '../components/ui/card';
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

const SECTION_HEADING_CLASS =
  'text-[length:var(--font-size-body)] font-bold leading-tight text-[var(--foreground)]';

function groupSessionsByDate(
  sessions: readonly PlannedSession[],
): readonly [string, PlannedSession[]][] {
  const grouped = new Map<string, PlannedSession[]>();

  for (const session of sessions) {
    const list = grouped.get(session.date) ?? [];
    list.push(session);
    grouped.set(session.date, list);
  }

  return [...grouped.entries()].sort(([left], [right]) => left.localeCompare(right));
}

/** The calendar view: weeks × weekdays with the session titles (REQ-F02-7). */
export function PlanCalendar({ plan }: { readonly plan: Plan }): ReactElement {
  const text = UI_TRANSLATION_EN.onboarding.preview;

  return (
    <Card asChild>
      <section className="flex flex-col gap-4 p-4">
        <h3 className={SECTION_HEADING_CLASS}>{text.calendarHeading} </h3>
        <div className="overflow-x-auto rounded-[var(--radius-field)] border border-[var(--color-field-border)]">
          <table className="w-full min-w-[44rem] border-separate border-spacing-0 text-left text-[var(--color-text)]">
            <caption className="border-b border-[var(--color-field-border)] px-3 py-2 text-left text-[length:var(--font-size-hint)] text-[var(--muted-foreground)]">
              {text.calendarCaption}{' '}
            </caption>
            <thead className="bg-[var(--color-bg)]">
              <tr>
                <th
                  scope="col"
                  className="sticky left-0 z-20 whitespace-nowrap border-b border-r border-[var(--color-field-border)] bg-[var(--color-bg)] px-3 py-2.5 text-[length:var(--font-size-hint)] font-bold text-[var(--muted-foreground)]"
                >
                  {text.weekColumn}{' '}
                </th>
                {CALENDAR_DAYS.map((day) => (
                  <th
                    key={day}
                    scope="col"
                    className="border-b border-r border-[var(--color-field-border)] px-3 py-2.5 text-[length:var(--font-size-hint)] font-bold text-[var(--muted-foreground)] last:border-r-0"
                  >
                    {text.weekdays[day]}{' '}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {plan.weeks.map((week) => (
                <tr key={week.weekNo}>
                  <th
                    scope="row"
                    className="sticky left-0 z-10 whitespace-nowrap border-b border-r border-[var(--color-field-border)] bg-[var(--color-card)] px-3 py-3 text-left text-[length:var(--font-size-hint)] font-bold text-[var(--foreground)]"
                  >
                    {formatUiText(text.weekCell, { week: String(week.weekNo) })}{' '}
                  </th>
                  {CALENDAR_DAYS.map((day) => {
                    const sessions = week.sessions.filter((session) => session.day === day);

                    return (
                      <td
                        key={day}
                        className="min-w-[5.5rem] border-b border-r border-[var(--color-field-border)] p-3 align-top last:border-r-0"
                      >
                        {sessions.length === 0 ? (
                          <Badge
                            variant="secondary"
                            className="rounded-[var(--radius-option)] border-[var(--color-field-border)] bg-[var(--color-bg)] font-medium text-[var(--muted-foreground)]"
                          >
                            {text.restDay}
                          </Badge>
                        ) : (
                          <div className="flex flex-col gap-1.5">
                            {sessions.map((session) => (
                              <div
                                key={session.id}
                                className="rounded-[var(--radius-option)] border border-[var(--color-field-border)] bg-[var(--color-bg)] px-2.5 py-1.5 text-[length:var(--font-size-hint)] font-medium leading-snug text-[var(--foreground)]"
                              >
                                {session.title}
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </Card>
  );
}

/** The week list: week number, phase, planned km, recovery marker and date-grouped sessions. */
export function PlanWeekList({ plan }: { readonly plan: Plan }): ReactElement {
  const text = UI_TRANSLATION_EN.onboarding.preview;

  return (
    <section className="flex flex-col gap-4">
      <h3 className={SECTION_HEADING_CLASS}>{text.weekListHeading} </h3>
      <ol className="flex flex-col gap-4">
        {plan.weeks.map((week) => {
          const dateGroups = groupSessionsByDate(week.sessions);

          return (
            <Card asChild key={week.weekNo}>
              <li className="flex flex-col gap-4 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-[length:var(--font-size-body)] font-extrabold leading-tight text-[var(--foreground)]">
                    {formatUiText(text.weekHeading, { week: String(week.weekNo) })}{' '}
                  </p>
                  <Badge
                    variant="secondary"
                    className="shrink-0 rounded-[var(--radius-option)] border-[var(--color-primary)] bg-[var(--color-primary-soft)] font-bold capitalize text-[var(--color-primary)]"
                  >
                    {week.phase}{' '}
                  </Badge>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-[var(--radius-field)] bg-[var(--color-primary-soft)] px-3 py-3">
                  <div className="flex flex-col gap-1">
                    <span className="text-[length:var(--font-size-hint)] font-bold uppercase tracking-wide text-[var(--color-primary)]">
                      {text.plannedKmLabel}{' '}
                    </span>
                    <p className="text-2xl font-extrabold leading-none tabular-nums text-[var(--color-primary)]">
                      {formatNumber(week.plannedKm, 1)}{' '}
                      <span className="text-[length:var(--font-size-hint)] font-bold">km</span>
                    </p>
                  </div>
                  {week.isRecovery ? (
                    <Badge
                      variant="secondary"
                      className="shrink-0 rounded-[var(--radius-option)] border-[var(--color-primary)] bg-[var(--card)] font-bold text-[var(--color-primary)]"
                    >
                      {text.recoveryLabel}{' '}
                    </Badge>
                  ) : null}
                </div>

                {week.sessions.length === 0 ? (
                  <p className="text-[length:var(--font-size-body)] text-[var(--muted-foreground)]">
                    {text.sessionsNone}
                  </p>
                ) : (
                  <div className="overflow-x-auto rounded-[var(--radius-field)] border border-[var(--color-field-border)]">
                    <table
                      aria-label={formatUiText(text.weekHeading, {
                        week: String(week.weekNo),
                      })}
                      className="w-full border-collapse text-left text-[var(--color-text)]"
                    >
                      <thead className="bg-[var(--color-bg)]">
                        <tr>
                          <th
                            scope="col"
                            className="border-b border-[var(--color-field-border)] px-3 py-2 text-[length:var(--font-size-hint)] font-bold text-[var(--muted-foreground)]"
                          >
                            {text.sessionsLabel}{' '}
                          </th>
                          <th
                            scope="col"
                            className="border-b border-[var(--color-field-border)] px-3 py-2 text-[length:var(--font-size-hint)] font-bold text-[var(--muted-foreground)]"
                          >
                            {text.targetLabel}{' '}
                          </th>
                        </tr>
                      </thead>
                      {dateGroups.map(([date, sessions]) => (
                        <tbody key={date}>
                          <tr>
                            <th
                              colSpan={2}
                              scope="colgroup"
                              className="border-b border-[var(--color-field-border)] bg-[var(--color-bg)] px-3 py-2 text-left text-[length:var(--font-size-hint)] font-bold text-[var(--muted-foreground)]"
                            >
                              {date}{' '}
                            </th>
                          </tr>
                          {sessions.map((session) => (
                            <tr key={session.id} className="align-top">
                              <td className="border-b border-[var(--color-field-border)] px-3 py-2.5">
                                <div className="flex flex-col gap-0.5">
                                  <span className="text-[length:var(--font-size-body)] font-semibold leading-snug text-[var(--foreground)]">
                                    {session.title}{' '}
                                  </span>
                                  <span className="text-[length:var(--font-size-hint)] text-[var(--muted-foreground)]">
                                    {text.weekdays[session.day]}{' '}
                                  </span>
                                </div>
                              </td>
                              <td className="border-b border-[var(--color-field-border)] px-3 py-2.5 text-[length:var(--font-size-hint)] text-[var(--muted-foreground)]">
                                {session.targets.length === 0
                                  ? '—'
                                  : session.targets.map((target) => target.label).join(', ')}{' '}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      ))}
                    </table>
                  </div>
                )}
              </li>
            </Card>
          );
        })}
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
    <section className="flex flex-col gap-4">
      <h3 className={SECTION_HEADING_CLASS}>{text.warningsHeading} </h3>
      <ul className="flex list-disc flex-col gap-2 pl-5 text-[length:var(--font-size-body)] text-[var(--warning)]">
        {warnings.map((warning, index) => (
          <li key={`${warning.code}:${index}`}>
            {warning.weekNo === undefined
              ? formatUiText(text.warningLineNoWeek, { message: warning.message })
              : formatUiText(text.warningLine, {
                  week: String(warning.weekNo),
                  message: warning.message,
                })}{' '}
          </li>
        ))}
      </ul>
    </section>
  );
}
