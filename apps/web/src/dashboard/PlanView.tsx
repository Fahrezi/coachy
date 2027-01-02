import { useEffect, useRef, useState, type ReactElement } from 'react';

import {
  formatDuration,
  type Activity,
  type Plan,
  type PlannedSession,
  type PlannedTarget,
  type RunReview,
  type StrengthReview,
} from '@coach/shared';

import { canEditSession } from '../../../../packages/planner/src/index';
import { useDistanceUnits } from '../app/services';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import type { SessionMatch, SessionStatus } from '../import/match';
import { addDaysLocalDate } from '../onboarding/dates';
import { templateExercises } from '../reviews/strength/templates';
import { formatDistanceKm, formatFriendlyDate, formatPace } from '../ui/formatters';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';
import { formatPlanLabel } from '../advice/format';
import { ReviewMarkers, runReviewMarkerFields, strengthReviewMarkerFields } from './ReviewMarkers';

/**
 * The Plan screen body (REQ-F04-1, REQ-F04-2, REQ-F04-7): every week of the newest plan with
 * its phase, planned km, recovery marker and each session with its title, distance and derived
 * status word (word + icon + tone, never colour alone). Tapping a session opens an inline
 * session detail with the target paces, the strength template, the linked activity, the review
 * markers and the review link (`/reviews?review=<id>` or `?strength=<id>`).
 *
 * A missing plan shows the honest empty state with the onboarding link. Nothing here writes,
 * constructs a service or reads the wall clock.
 */
const TEXT = UI_TRANSLATION_EN;

const STATUS_TONE: Readonly<Record<SessionStatus, string>> = {
  done: 'text-[var(--success)]',
  partial: 'text-[var(--warning)]',
  missed: 'text-[var(--danger)]',
  pending: 'text-[var(--muted-foreground)]',
};

export interface PlanViewProps {
  readonly plan: Plan | null;
  readonly matches: readonly SessionMatch[];
  readonly activities: readonly Activity[];
  readonly runReviews: readonly RunReview[];
  readonly strengthReviews: readonly StrengthReview[];
  readonly skipped: number;
  readonly todayLocalDate?: string;
  readonly onEditSession?: (session: PlannedSession) => void;
  readonly onCompleteSession?: (session: PlannedSession) => void;
  readonly onAddSession?: (weekNo: number) => void;
  readonly selectedSessionId?: string | null;
  readonly onSelectedSessionChange?: (sessionId: string | null) => void;
  readonly focusedWeekNo?: number | null;
}

function weekNoContaining(plan: Plan, todayLocalDate: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(todayLocalDate)) {
    return null;
  }

  const week = plan.weeks.find(
    (candidate) =>
      todayLocalDate >= candidate.startDate &&
      todayLocalDate <= addDaysLocalDate(candidate.startDate, 6),
  );

  return week?.weekNo ?? null;
}

function orderedWeeks(plan: Plan, currentWeekNo: number | null): readonly Plan['weeks'][number][] {
  if (currentWeekNo === null) {
    return plan.weeks;
  }

  return [
    ...plan.weeks.filter((week) => week.weekNo === currentWeekNo),
    ...plan.weeks.filter((week) => week.weekNo !== currentWeekNo),
  ];
}

export function PlanView({
  plan,
  matches,
  activities,
  runReviews,
  strengthReviews,
  skipped,
  todayLocalDate = '',
  onEditSession,
  onCompleteSession,
  onAddSession,
  selectedSessionId,
  onSelectedSessionChange,
  focusedWeekNo = null,
}: PlanViewProps): ReactElement {
  const units = useDistanceUnits();
  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(null);
  const selectedId = selectedSessionId === undefined ? internalSelectedId : selectedSessionId;
  const weekRefs = useRef(new Map<number, HTMLElement>());

  useEffect(() => {
    if (focusedWeekNo === null) {
      return;
    }

    const node = weekRefs.current.get(focusedWeekNo);
    node?.scrollIntoView?.({ block: 'start' });
  }, [focusedWeekNo]);

  function selectSession(sessionId: string | null): void {
    setInternalSelectedId(sessionId);
    onSelectedSessionChange?.(sessionId);
  }

  if (plan === null) {
    return (
      <section className="flex flex-col gap-2">
        <p className="text-base text-[var(--muted-foreground)]">{TEXT.plan.empty}</p>
        <a
          href="/onboarding"
          className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-transparent bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] min-h-11 w-fit px-4 text-base font-semibold"
        >
          {TEXT.plan.onboardingLink}
        </a>
      </section>
    );
  }

  const matchesById = new Map(matches.map((match) => [match.plannedSessionId, match] as const));
  const currentWeekNo = weekNoContaining(plan, todayLocalDate);
  const visibleWeeks = orderedWeeks(plan, currentWeekNo);

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold text-[var(--foreground)]">{TEXT.plan.weeksHeading}</h2>
      {skipped > 0 ? (
        <p role="status" className="text-sm text-[var(--warning)]">
          {TEXT.plan.malformed}
        </p>
      ) : null}
      {visibleWeeks.map((week) => {
        const sessions = weeksSessionsByMatchOrder(week.sessions, matches);
        const isCurrentWeek = week.weekNo === currentWeekNo;
        const weekEnd = addDaysLocalDate(week.startDate, 6);
        const canAdd =
          onAddSession !== undefined && todayLocalDate !== '' && weekEnd >= todayLocalDate;

        return (
          <Card asChild key={week.weekNo}>
            <section
              ref={(node) => {
                if (node === null) {
                  weekRefs.current.delete(week.weekNo);
                } else {
                  weekRefs.current.set(week.weekNo, node);
                }
              }}
              data-week={week.weekNo}
              data-focused={week.weekNo === focusedWeekNo ? 'true' : undefined}
              className="flex flex-col gap-3 p-4"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <h3 className="text-base font-semibold text-[var(--foreground)]">
                  {formatUiText(TEXT.plan.weekHeading, { week: String(week.weekNo) })}
                </h3>
                {isCurrentWeek ? (
                  <span className="rounded-[var(--radius-pill)] bg-[var(--secondary)] px-2.5 py-1 text-xs font-bold text-[var(--primary-strong)]">
                    {TEXT.plan.currentWeekLabel}
                  </span>
                ) : null}
              </div>
              <div className="flex flex-col gap-1 rounded-[var(--radius-option)] bg-[var(--muted)] px-3 py-2 text-sm text-[var(--muted-foreground)]">
                <p>
                  {formatUiText(TEXT.plan.weekRange, {
                    start: formatFriendlyDate(week.startDate),
                    end: formatFriendlyDate(weekEnd),
                  })}
                </p>
                <p>
                  {formatUiText(TEXT.plan.phaseLabel, {
                    phase: phaseLabel(week.phase),
                  })}
                </p>
                <p>{formatUiText(TEXT.plan.plannedKm, { value: formatNumber(week.plannedKm) })}</p>
                <p>{week.isRecovery ? `${TEXT.plan.recovery} ⟳` : TEXT.plan.normal}</p>
              </div>
              {canAdd ? (
                <Button
                  variant="secondary"
                  size="sm"
                  className="w-fit"
                  onClick={() => {
                    onAddSession?.(week.weekNo);
                  }}
                >
                  {TEXT.plan.addSession}
                </Button>
              ) : null}
              {sessions.length === 0 ? (
                <p className="text-sm text-[var(--muted-foreground)]">{TEXT.plan.noSessions}</p>
              ) : (
                <ul className="flex flex-col gap-2.5">
                  {sessions.map((session) => {
                    const match = matchesById.get(session.id) ?? null;
                    const status: SessionStatus = match?.status ?? 'pending';
                    const selected = selectedId === session.id;

                    return (
                      <li key={session.id} className="flex flex-col gap-2">
                        <Button
                          variant="secondary"
                          aria-expanded={selected}
                          className="flex min-h-11 w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 rounded-[var(--radius-option)] px-3 py-2.5 text-left text-sm"
                          onClick={() => {
                            selectSession(selected ? null : session.id);
                          }}
                        >
                          <span className="font-medium">{session.title}</span>
                          <span className="text-xs text-[var(--muted-foreground)]">
                            {formatFriendlyDate(session.date)}
                          </span>
                          <span>{formatDistanceKm(session.plannedDistanceM, units)}</span>
                          <span
                            data-status={status}
                            className={`font-semibold ${STATUS_TONE[status]}`}
                          >
                            {`${TEXT.plan.statusIcons[status]} ${TEXT.plan.statuses[status]}`}
                          </span>
                        </Button>
                        <SessionRowMarkers
                          session={session}
                          runReviews={runReviews}
                          strengthReviews={strengthReviews}
                        />
                        {selected ? (
                          <SessionDetail
                            session={session}
                            match={match}
                            activities={activities}
                            runReviews={runReviews}
                            strengthReviews={strengthReviews}
                            canEdit={
                              onEditSession !== undefined && canEditSession(session, todayLocalDate)
                            }
                            onEdit={onEditSession}
                            onComplete={onCompleteSession}
                          />
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </Card>
        );
      })}
    </section>
  );
}

function formatNumber(value: number): string {
  return Number.isFinite(value) ? String(Math.round(value * 10) / 10) : '—';
}

function phaseLabel(phase: string): string {
  const labels = TEXT.plan.phases as Readonly<Record<string, string | undefined>>;

  return labels[phase] ?? phase;
}

/** Sessions of a week ordered by their derived match (`date`, then id), members not in the
 * matches last so nothing is ever hidden. */
function weeksSessionsByMatchOrder(
  sessions: readonly PlannedSession[],
  matches: readonly SessionMatch[],
): readonly PlannedSession[] {
  const order = new Map(matches.map((match, index) => [match.plannedSessionId, index] as const));

  return [...sessions].sort((left, right) => {
    const leftIndex = order.get(left.id);
    const rightIndex = order.get(right.id);

    if (leftIndex !== undefined && rightIndex !== undefined) {
      return leftIndex - rightIndex;
    }

    if (leftIndex !== undefined) {
      return -1;
    }

    if (rightIndex !== undefined) {
      return 1;
    }

    return left.date === right.date
      ? left.id.localeCompare(right.id)
      : left.date.localeCompare(right.date);
  });
}

function liveRunReview(
  session: PlannedSession,
  runReviews: readonly RunReview[],
): RunReview | null {
  return (
    runReviews
      .filter((review) => review.deletedAt === null && review.plannedSessionId === session.id)
      .reduce<RunReview | null>((latest, candidate) => {
        if (latest === null || candidate.updatedAt >= latest.updatedAt) {
          return candidate;
        }
        return latest;
      }, null) ?? null
  );
}

function liveStrengthReview(
  session: PlannedSession,
  strengthReviews: readonly StrengthReview[],
): StrengthReview | null {
  return (
    strengthReviews
      .filter((review) => review.deletedAt === null && review.plannedSessionId === session.id)
      .reduce<StrengthReview | null>((latest, candidate) => {
        if (latest === null || candidate.updatedAt >= latest.updatedAt) {
          return candidate;
        }
        return latest;
      }, null) ?? null
  );
}

function SessionRowMarkers({
  session,
  runReviews,
  strengthReviews,
}: {
  readonly session: PlannedSession;
  readonly runReviews: readonly RunReview[];
  readonly strengthReviews: readonly StrengthReview[];
}): ReactElement | null {
  const fields =
    session.slot === 'strength'
      ? strengthReviewMarkerFields(liveStrengthReview(session, strengthReviews))
      : runReviewMarkerFields(liveRunReview(session, runReviews));

  return <ReviewMarkers fields={fields} />;
}

function SessionDetail({
  session,
  match,
  activities,
  runReviews,
  strengthReviews,
  canEdit,
  onEdit,
  onComplete,
}: {
  readonly session: PlannedSession;
  readonly match: SessionMatch | null;
  readonly activities: readonly Activity[];
  readonly runReviews: readonly RunReview[];
  readonly strengthReviews: readonly StrengthReview[];
  readonly canEdit: boolean;
  readonly onEdit?: (session: PlannedSession) => void;
  readonly onComplete?: (session: PlannedSession) => void;
}): ReactElement {
  const units = useDistanceUnits();
  const isStrength = session.slot === 'strength';
  const runReview = isStrength ? null : liveRunReview(session, runReviews);
  const strengthReview = isStrength ? liveStrengthReview(session, strengthReviews) : null;
  const fields = isStrength
    ? strengthReviewMarkerFields(strengthReview)
    : runReviewMarkerFields(runReview);
  const linkedReviewLink = isStrength
    ? `/reviews?strength=${encodeURIComponent(session.id)}`
    : `/reviews?review=${encodeURIComponent(session.id)}`;
  const hasReview = runReview !== null || strengthReview !== null;
  const linkedActivity = linkedActivityOf(match, activities);
  const completed = (match?.activityIds.length ?? 0) > 0;

  return (
    <Card asChild>
      <section className="flex flex-col gap-2 p-4 text-sm text-[var(--muted-foreground)]">
        <p>{formatUiText(TEXT.plan.sessionDate, { date: formatFriendlyDate(session.date) })}</p>
        <p>{formatUiText(TEXT.plan.sessionKind, { kind: formatPlanLabel(session.kind) })}</p>
        <p>
          {formatUiText(TEXT.plan.sessionDistance, {
            distance: formatDistanceKm(session.plannedDistanceM, units),
          })}
        </p>
        <div className="flex flex-wrap gap-2">
          {onComplete === undefined ? null : (
            <Button
              size="sm"
              className="w-fit"
              onClick={() => {
                onComplete(session);
              }}
            >
              {completed ? TEXT.dashboard.updateAction : TEXT.dashboard.completeAction}
            </Button>
          )}
          {canEdit && onEdit !== undefined ? (
            <Button
              variant="secondary"
              size="sm"
              className="w-fit"
              onClick={() => {
                onEdit(session);
              }}
            >
              {TEXT.plan.editor.editAction}
            </Button>
          ) : null}
        </div>

        <h4 className="text-base font-semibold text-[var(--foreground)]">
          {TEXT.plan.targetsHeading}
        </h4>
        {session.targets.length === 0 ? (
          <p>{TEXT.plan.targetsNone}</p>
        ) : (
          session.targets.map((target, index) => (
            <p key={`${target.label}-${String(index)}`}>{targetLine(target)}</p>
          ))
        )}

        {session.strengthTemplate === null ? null : (
          <div className="flex flex-col gap-1">
            <p className="font-medium">
              {formatUiText(TEXT.plan.strengthTemplate, { template: session.strengthTemplate })}
            </p>
            <p className="font-medium">{TEXT.plan.strengthExercisesHeading}</p>
            {templateExercises(session.strengthTemplate).map((exercise) => (
              <p key={exercise.exerciseId}>
                {formatUiText(TEXT.plan.strengthExerciseLine, {
                  name: exercise.name,
                  sets: String(exercise.plannedSets),
                  reps: String(exercise.plannedReps),
                })}
              </p>
            ))}
          </div>
        )}

        <h4 className="text-base font-semibold text-[var(--foreground)]">
          {TEXT.plan.linkedActivityHeading}
        </h4>
        {linkedActivity === null ? (
          <p>{TEXT.plan.linkedActivityNone}</p>
        ) : (
          <>
            <p>
              {formatUiText(TEXT.plan.linkedActivityLine, {
                date: formatFriendlyDate(linkedActivity.localDate),
                distance: formatDistanceKm(linkedActivity.distanceM, units),
                duration: formatDuration(linkedActivity.movingTimeS),
              })}
            </p>
            <a
              href={`/activity/${encodeURIComponent(linkedActivity.id)}`}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] min-h-11 w-fit px-3 text-sm font-medium"
            >
              {TEXT.plan.openActivity}
            </a>
          </>
        )}

        <h4 className="text-base font-semibold text-[var(--foreground)]">
          {TEXT.plan.linkedReviewHeading}
        </h4>
        {fields === null ? (
          <p>{TEXT.plan.linkedReviewNone}</p>
        ) : (
          <>
            <ReviewMarkers fields={fields} />
            {reviewNote(runReview ?? strengthReview) === null ? null : (
              <p className="whitespace-pre-wrap">{reviewNote(runReview ?? strengthReview)}</p>
            )}
          </>
        )}
        <a
          href={linkedReviewLink}
          className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-transparent bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] min-h-11 w-fit px-3 text-sm font-semibold"
        >
          {hasReview
            ? TEXT.plan.openReview
            : isStrength
              ? TEXT.plan.logStrength
              : TEXT.plan.logReview}
        </a>
      </section>
    </Card>
  );
}

/** The review note as text, or `null` when the review carries none. */
function reviewNote(review: RunReview | StrengthReview | null): string | null {
  if (review === null || review.note === undefined || review.note === '') {
    return null;
  }

  return review.note;
}

function targetLine(target: PlannedTarget): string {
  const label = formatPlanLabel(target.label);

  return target.paceSecPerKm === null
    ? formatUiText(TEXT.plan.targetNoPace, { label })
    : formatUiText(TEXT.plan.targetLine, { label, pace: formatPace(target.paceSecPerKm) });
}

function linkedActivityOf(
  match: SessionMatch | null,
  activities: readonly Activity[],
): Activity | null {
  if (match === null || match.activityIds.length === 0) {
    return null;
  }

  for (const id of match.activityIds) {
    const found = activities.find((activity) => activity.id === id);

    if (found !== undefined) {
      return found;
    }
  }

  return null;
}
