import type { ReactElement } from 'react';

import type { Activity, Plan, PlannedSession } from '@coach/shared';

import { useDistanceUnits } from '../app/services';
import { formatPlanLabel } from '../advice/format';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import { InfoTip } from '../components/ui/InfoTip';
import { matchActivities, type SessionStatus } from '../import/match';
import { formatDistanceKm, formatFriendlyDate, formatPace } from '../ui/formatters';
import type { GlossaryTermId } from '../ui/glossary';
import { EmptyLine } from '../ui/states';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';

const TEXT = UI_TRANSLATION_EN;

const STATUS_CLASS: Readonly<Record<SessionStatus, string>> = {
  done: 'border-[var(--success-border)] bg-[var(--success-surface)] text-[var(--success)]',
  partial: 'border-[var(--warning-border)] bg-[var(--warning-surface)] text-[var(--warning)]',
  missed: 'border-[var(--danger-border)] bg-[var(--danger-surface)] text-[var(--danger)]',
  pending: 'border-[var(--border)] bg-[var(--muted)] text-[var(--muted-foreground)]',
};

const TARGET_TERMS: Readonly<Record<string, GlossaryTermId>> = {
  easy: 'easyPace',
  marathon: 'marathonPace',
  threshold: 'thresholdPace',
  interval: 'intervalPace',
  repetition: 'repetitionPace',
};

type MeaningKey = keyof typeof TEXT.dashboard.meaning;

export interface DayScheduleProps {
  readonly plan: Plan | null;
  readonly activities: readonly Activity[];
  readonly todayLocalDate: string;
  readonly selectedDate: string;
  readonly onComplete: (sessionId: string) => void;
  readonly onEdit: (sessionId: string) => void;
}

function allSessions(plan: Plan | null): readonly PlannedSession[] {
  return plan === null ? [] : plan.weeks.flatMap((week) => week.sessions);
}

function targetTerm(label: string): GlossaryTermId | null {
  return TARGET_TERMS[label.trim().toLowerCase()] ?? null;
}

function meaningKey(session: PlannedSession): MeaningKey {
  if (session.slot === 'strength') {
    return 'strength';
  }

  const kind = session.kind.toLowerCase();

  if (kind.includes('interval') || kind.includes('repeat') || kind.includes('speed')) {
    return 'interval';
  }
  if (kind.includes('tempo') || kind.includes('threshold')) {
    return 'tempo';
  }
  if (kind.includes('race')) {
    return 'race';
  }
  if (kind.includes('recovery')) {
    return 'recovery';
  }
  if (kind.includes('easy')) {
    return 'easy';
  }
  if (kind.includes('long')) {
    return 'long';
  }
  if (session.slot === 'long') {
    return 'long';
  }
  if (session.slot === 'quality') {
    return 'quality';
  }

  return 'generic';
}

function nextSessionAfter(
  sessions: readonly PlannedSession[],
  selectedDate: string,
): PlannedSession | null {
  const later = sessions
    .filter((session) => session.date > selectedDate)
    .slice()
    .sort((left, right) =>
      left.date === right.date
        ? left.id.localeCompare(right.id)
        : left.date.localeCompare(right.date),
    );

  return later[0] ?? null;
}

/** What is planned for the selected day (today by default), with plain-language explanations. */
export function DaySchedule({
  plan,
  activities,
  todayLocalDate,
  selectedDate,
  onComplete,
  onEdit,
}: DayScheduleProps): ReactElement {
  const units = useDistanceUnits();
  const sessions = allSessions(plan);
  const selectedSessions = sessions
    .filter((session) => session.date === selectedDate)
    .slice()
    .sort((left, right) => left.id.localeCompare(right.id));
  const next = nextSessionAfter(sessions, selectedDate);
  const isToday = selectedDate === todayLocalDate;
  const heading = isToday ? TEXT.dashboard.todayHeading : TEXT.dashboard.selectedDayHeading;
  const matches = matchActivities({ plan, activities, today: todayLocalDate });
  const matchById = new Map(matches.map((match) => [match.plannedSessionId, match] as const));

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xl font-semibold text-[var(--foreground)]">{heading}</h2>
      {plan === null ? (
        <>
          <EmptyLine text={TEXT.dashboard.noPlan} />
          <a
            href="/onboarding"
            className="inline-flex min-h-11 items-center self-start rounded-md px-3 text-sm font-medium text-[var(--primary-strong)] hover:bg-[var(--muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
          >
            {TEXT.plan.onboardingLink}
          </a>
        </>
      ) : (
        <>
          <p className="text-sm text-[var(--muted-foreground)]">
            {isToday
              ? formatUiText(TEXT.dashboard.todayDate, { date: formatFriendlyDate(selectedDate) })
              : formatUiText(TEXT.dashboard.selectedDateLabel, {
                  date: formatFriendlyDate(selectedDate),
                })}
          </p>
          {selectedSessions.length === 0 ? (
            <Card className="flex flex-col gap-2 p-4">
              <p className="text-base font-semibold text-[var(--foreground)]">
                {TEXT.dashboard.restDayHeading}
              </p>
              <EmptyLine
                text={isToday ? TEXT.dashboard.noSessionToday : TEXT.dashboard.restDayBody}
              />
              {next === null ? null : (
                <div className="flex flex-col gap-0.5">
                  <p className="text-sm font-medium text-[var(--foreground)]">
                    {formatUiText(TEXT.dashboard.restDayNext, {
                      date: formatFriendlyDate(next.date),
                    })}
                  </p>
                  <p className="text-sm text-[var(--muted-foreground)]">{next.title}</p>
                  <p className="text-sm text-[var(--muted-foreground)]">
                    {formatUiText(TEXT.dashboard.sessionDistance, {
                      distance: formatDistanceKm(next.plannedDistanceM, units),
                    })}
                  </p>
                </div>
              )}
            </Card>
          ) : (
            <div className="flex flex-col gap-2">
              {selectedSessions.map((session) => {
                const match = matchById.get(session.id) ?? null;
                const status: SessionStatus = match?.status ?? 'pending';
                const completed = (match?.activityIds.length ?? 0) > 0;

                return (
                  <Card key={session.id} className="flex flex-col gap-2 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-base font-semibold text-[var(--foreground)]">
                        {session.title}
                      </h3>
                      <Badge variant="outline" className={STATUS_CLASS[status]}>
                        {`${TEXT.plan.statusIcons[status]} ${TEXT.plan.statuses[status]}`}
                      </Badge>
                    </div>
                    <p className="text-sm text-[var(--muted-foreground)]">
                      {TEXT.dashboard.meaning[meaningKey(session)]}
                    </p>
                    <p className="text-sm text-[var(--muted-foreground)]">
                      {formatUiText(TEXT.dashboard.sessionKind, { kind: session.kind })}
                    </p>
                    <p className="text-sm text-[var(--muted-foreground)]">
                      {formatUiText(TEXT.dashboard.sessionDistance, {
                        distance: formatDistanceKm(session.plannedDistanceM, units),
                      })}
                    </p>
                    {session.slot === 'strength' && session.strengthTemplate !== null ? (
                      <div className="flex flex-col gap-1">
                        <p className="text-sm text-[var(--muted-foreground)]">
                          {formatUiText(TEXT.dashboard.strengthTemplateLine, {
                            template: session.strengthTemplate,
                          })}
                        </p>
                        <a
                          href="/strength"
                          className="inline-flex min-h-11 items-center self-start rounded-md px-3 text-sm font-medium text-[var(--primary-strong)] hover:bg-[var(--muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)]"
                        >
                          {TEXT.dashboard.openStrength}
                        </a>
                      </div>
                    ) : null}
                    {session.targets.length === 0 ? null : (
                      <div className="flex flex-col gap-1">
                        <p className="text-sm font-medium text-[var(--foreground)]">
                          {TEXT.dashboard.targetsHeading}
                        </p>
                        <ul className="flex flex-col gap-1">
                          {session.targets.map((target, index) => {
                            const term = targetTerm(target.label);
                            const targetText =
                              target.paceSecPerKm === null
                                ? formatUiText(TEXT.dashboard.targetNoPace, {
                                    label: formatPlanLabel(target.label),
                                  })
                                : formatUiText(TEXT.dashboard.targetLine, {
                                    label: formatPlanLabel(target.label),
                                    pace: formatPace(target.paceSecPerKm),
                                  });

                            return (
                              <li
                                key={`${target.label}-${String(index)}`}
                                className="flex flex-wrap items-center gap-1 text-sm text-[var(--muted-foreground)]"
                              >
                                <span>{targetText}</span>
                                {term === null ? null : <InfoTip term={term} />}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}
                    <div>
                      <Button
                        variant="default"
                        onClick={() => {
                          if (completed) {
                            onEdit(session.id);
                          } else {
                            onComplete(session.id);
                          }
                        }}
                      >
                        {completed ? TEXT.dashboard.updateAction : TEXT.dashboard.completeAction}
                      </Button>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
