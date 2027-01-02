import { Dumbbell, Footprints, Ruler, Tag, Timer } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import type { Activity, Plan, PlannedSession } from '@coach/shared';

import { useDistanceUnits } from '../app/services';
import { formatPlanLabel } from '../advice/format';
import { AppLink } from '../components/AppLink';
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

/** Compact meta badge with a small context icon and the exact existing sentence text. */
function MetaBadge({
  icon,
  text,
  tone = 'secondary',
}: {
  readonly icon: ReactNode;
  readonly text: string;
  readonly tone?: 'secondary' | 'outline';
}): ReactElement {
  return (
    <Badge
      variant={tone}
      className="gap-1.5 rounded-[var(--radius-option)] border-[var(--color-field-border)] bg-[var(--card)] py-1 normal-case text-[var(--foreground)]"
    >
      <span aria-hidden="true" className="text-[var(--muted-foreground)]">
        {icon}
      </span>
      <span>{text}</span>
    </Badge>
  );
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
    <section className="flex flex-col gap-3">
      <Card className="flex flex-col gap-3 p-4 text-[var(--color-text)]">
        <div className="flex flex-col gap-1">
          <h2
            aria-label={heading}
            className="text-[length:var(--font-size-hint)] font-bold uppercase leading-none tracking-wide text-[var(--primary)]"
          >
            {heading}
          </h2>
          {plan === null ? null : (
            <p className="text-[length:var(--font-size-hint)] text-[var(--muted-foreground)]">
              {isToday
                ? formatUiText(TEXT.dashboard.todayDate, {
                    date: formatFriendlyDate(selectedDate),
                  })
                : formatUiText(TEXT.dashboard.selectedDateLabel, {
                    date: formatFriendlyDate(selectedDate),
                  })}
            </p>
          )}
        </div>

        {plan === null ? (
          <>
            <EmptyLine text={TEXT.dashboard.noPlan} />
            <Button
              asChild
              className="w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] active:opacity-90 disabled:opacity-50"
            >
              <AppLink to="/onboarding">{TEXT.plan.onboardingLink}</AppLink>
            </Button>
          </>
        ) : selectedSessions.length === 0 ? (
          <div className="flex flex-col gap-2">
            <p className="text-[length:var(--font-size-body)] font-bold text-[var(--foreground)]">
              {TEXT.dashboard.restDayHeading}
            </p>
            <EmptyLine
              text={isToday ? TEXT.dashboard.noSessionToday : TEXT.dashboard.restDayBody}
            />
            {next === null ? null : (
              <div className="flex flex-col gap-2 border-t border-[var(--color-field-border)] pt-3">
                <p className="text-[length:var(--font-size-hint)] font-medium text-[var(--foreground)]">
                  {formatUiText(TEXT.dashboard.restDayNext, {
                    date: formatFriendlyDate(next.date),
                  })}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge
                    variant="secondary"
                    className="rounded-[var(--radius-option)] border-[var(--color-field-border)] bg-[var(--card)] text-[var(--foreground)]"
                  >
                    {next.title}
                  </Badge>
                  <MetaBadge
                    icon={<Ruler className="h-3.5 w-3.5" />}
                    text={formatUiText(TEXT.dashboard.sessionDistance, {
                      distance: formatDistanceKm(next.plannedDistanceM, units),
                    })}
                  />
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {selectedSessions.map((session) => {
              const match = matchById.get(session.id) ?? null;
              const status: SessionStatus = match?.status ?? 'pending';
              const completed = (match?.activityIds.length ?? 0) > 0;
              const isStrength = session.slot === 'strength';

              return (
                <Card asChild key={session.id}>
                  <article className="flex flex-col gap-3 p-4 text-[var(--color-text)]">
                    <div className="flex items-start gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[var(--radius-option)] bg-[var(--color-primary-soft)] text-[var(--primary)]">
                        {isStrength ? (
                          <Dumbbell aria-hidden="true" className="h-6 w-6" />
                        ) : (
                          <Footprints aria-hidden="true" className="h-6 w-6" />
                        )}
                      </span>
                      <div className="flex min-w-0 flex-1 flex-col gap-1">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <h3 className="text-[length:var(--font-size-body)] font-bold leading-tight text-[var(--foreground)]">
                            {session.title}
                          </h3>
                          <Badge variant="outline" className={STATUS_CLASS[status]}>
                            {`${TEXT.plan.statusIcons[status]} ${TEXT.plan.statuses[status]}`}
                          </Badge>
                        </div>
                        <p className="text-[length:var(--font-size-hint)] text-[var(--muted-foreground)]">
                          {TEXT.dashboard.meaning[meaningKey(session)]}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <MetaBadge
                        icon={<Tag className="h-3.5 w-3.5" />}
                        text={formatUiText(TEXT.dashboard.sessionKind, { kind: session.kind })}
                      />
                      <MetaBadge
                        icon={<Ruler className="h-3.5 w-3.5" />}
                        text={formatUiText(TEXT.dashboard.sessionDistance, {
                          distance: formatDistanceKm(session.plannedDistanceM, units),
                        })}
                      />
                    </div>

                    {isStrength && session.strengthTemplate !== null ? (
                      <div className="flex flex-wrap items-center gap-2 border-t border-[var(--color-field-border)] pt-3">
                        <MetaBadge
                          icon={<Dumbbell className="h-3.5 w-3.5" />}
                          text={formatUiText(TEXT.dashboard.strengthTemplateLine, {
                            template: session.strengthTemplate,
                          })}
                        />
                        <Button asChild variant="secondary" size="sm" className="w-fit">
                          <AppLink to="/strength">{TEXT.dashboard.openStrength}</AppLink>
                        </Button>
                      </div>
                    ) : null}

                    {session.targets.length === 0 ? null : (
                      <div className="flex flex-col gap-2 border-t border-[var(--color-field-border)] pt-3">
                        <p className="flex items-center gap-2 text-[length:var(--font-size-hint)] font-bold text-[var(--foreground)]">
                          <Timer
                            aria-hidden="true"
                            className="h-4 w-4 text-[var(--muted-foreground)]"
                          />
                          {TEXT.dashboard.targetsHeading}
                        </p>
                        <ul className="flex flex-col gap-1.5">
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
                                className="flex flex-wrap items-center justify-between gap-2 text-[length:var(--font-size-hint)] text-[var(--muted-foreground)] tabular-nums"
                              >
                                <span>{targetText}</span>
                                {term === null ? null : <InfoTip term={term} />}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[var(--color-field-border)] pt-3">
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
                  </article>
                </Card>
              );
            })}
          </div>
        )}
      </Card>
    </section>
  );
}
