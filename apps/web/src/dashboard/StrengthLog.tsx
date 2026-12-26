import { useEffect, useState, type ReactElement } from 'react';

import { REVIEW_TRANSLATION_EN, type StrengthReview, type PlannedSession } from '@coach/shared';

import type { AppServices } from '../app/services';
import { ErrorLine, LoadingLine } from '../ui/states';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';
import { loadDashboardRecords, type DashboardRecords } from './records';
import { feltStrengthWord, strengthChallengeLabels } from './ReviewMarkers';
import {
  STRENGTH_TEMPLATE_IDS,
  STRENGTH_TEMPLATES,
  templateExercises,
} from '../reviews/strength/templates';

/**
 * The `/strength` screen body (REQ-F04-4): templates A/B/C with the planned sets, reps and
 * weight per exercise (`STRENGTH_TEMPLATES`, `templateExercises`), the planned strength sessions
 * of the newest plan, and the recent strength sessions with their `strengthFeel` and RPE.
 *
 * Every entry links into the existing Phase 7 `StrengthSessionScreen` at `/reviews?strength=<id>`
 * — this screen has no second strength form and writes nothing. Loading, error (with Retry) and
 * per-section empty states are honest; malformed rows are skipped with one line.
 */
const TEXT = UI_TRANSLATION_EN;

type LogState =
  | { readonly status: 'loading' }
  | { readonly status: 'error' }
  | { readonly status: 'ready'; readonly records: DashboardRecords };

export function StrengthLog({ services }: { readonly services: AppServices }): ReactElement {
  const [state, setState] = useState<LogState>({ status: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading' });

    void (async () => {
      try {
        const records = await loadDashboardRecords(services);

        if (!cancelled) {
          setState({ status: 'ready', records });
        }
      } catch {
        if (!cancelled) {
          setState({ status: 'error' });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [services, reloadKey]);

  if (state.status === 'loading') {
    return <LoadingLine />;
  }

  if (state.status === 'error') {
    return (
      <ErrorLine
        onRetry={() => {
          setReloadKey((key) => key + 1);
        }}
      />
    );
  }

  const { records } = state;
  const plannedSessions = plannedStrengthSessions(records);
  const recent = liveStrengthReviewsNewestFirst(records.strengthReviews);

  return (
    <div className="flex flex-col gap-4">
      {records.skipped > 0 ? (
        <p role="status" className="text-sm text-[var(--warning)] text-[var(--warning)]">
          {TEXT.strengthLog.malformed}
        </p>
      ) : null}

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
          {TEXT.strengthLog.templatesHeading}
        </h2>
        {STRENGTH_TEMPLATE_IDS.map((template) => (
          <section
            key={template}
            className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] flex flex-col gap-1 p-3"
          >
            <h3 className="text-base font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
              {formatUiText(TEXT.strengthLog.templateHeading, {
                template: STRENGTH_TEMPLATES[template].template,
              })}
            </h3>
            <ul className="flex flex-col gap-1 text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
              {templateExercises(template).map((exercise) => (
                <li key={exercise.exerciseId} className="flex flex-col">
                  <span className="font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
                    {formatUiText(TEXT.strengthLog.exerciseLine, { name: exercise.name })}
                  </span>
                  <span>
                    {formatUiText(TEXT.strengthLog.exercisePlanned, {
                      sets: String(exercise.plannedSets),
                      reps: String(exercise.plannedReps),
                    })}{' '}
                    ·{' '}
                    {exercise.plannedWeightKg === null
                      ? TEXT.strengthLog.weightNotSet
                      : formatUiText(TEXT.strengthLog.plannedWeight, {
                          weight: String(exercise.plannedWeightKg),
                        })}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
          {TEXT.strengthLog.plannedHeading}
        </h2>
        {records.plan === null ? (
          <p className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
            {TEXT.strengthLog.noPlan}
          </p>
        ) : plannedSessions.length === 0 ? (
          <p className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
            {TEXT.strengthLog.plannedEmpty}
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {plannedSessions.map((session) => (
              <li
                key={session.id}
                className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] flex flex-col gap-1 p-3 text-sm text-[var(--muted-foreground)]"
              >
                <span className="font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
                  {formatUiText(TEXT.strengthLog.plannedDate, {
                    date: session.date,
                    title: session.title,
                  })}
                </span>
                {session.strengthTemplate === null ? null : (
                  <span>
                    {formatUiText(TEXT.strengthLog.sessionTemplate, {
                      template: session.strengthTemplate,
                    })}
                  </span>
                )}
                <a
                  href={`/reviews?strength=${encodeURIComponent(session.id)}`}
                  className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-transparent bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] min-h-11 w-fit px-3 text-sm font-semibold"
                >
                  {TEXT.strengthLog.openSession}
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
          {TEXT.strengthLog.recentHeading}
        </h2>
        {recent.length === 0 ? (
          <p className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
            {TEXT.strengthLog.recentEmpty}
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {recent.map((review) => {
              const word = feltStrengthWord(review.strengthFeel);
              const challenges = strengthChallengeLabels(review.challenges);

              return (
                <li
                  key={review.id}
                  className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] flex flex-col gap-1 p-3 text-sm text-[var(--muted-foreground)]"
                >
                  <span className="font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
                    {formatUiText(TEXT.strengthLog.recentLine, {
                      date: review.date,
                      template: review.template,
                    })}
                  </span>
                  <span>
                    {formatUiText(TEXT.strengthLog.strengthFeel, {
                      word: word ?? REVIEW_TRANSLATION_EN.feltStrength.ok,
                      value: String(review.strengthFeel),
                    })}
                  </span>
                  <span>{formatUiText(TEXT.strengthLog.rpe, { value: String(review.rpe) })}</span>
                  {challenges.length === 0 ? null : (
                    <span>
                      {formatUiText(TEXT.strengthLog.challenges, {
                        labels: challenges.join(', '),
                      })}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

function plannedStrengthSessions(records: DashboardRecords): readonly PlannedSession[] {
  if (records.plan === null) {
    return [];
  }

  const sessions: PlannedSession[] = [];

  for (const week of records.plan.weeks) {
    for (const session of week.sessions) {
      if (session.slot === 'strength') {
        sessions.push(session);
      }
    }
  }

  return sessions.sort((left, right) =>
    left.date === right.date
      ? left.id.localeCompare(right.id)
      : left.date.localeCompare(right.date),
  );
}

function liveStrengthReviewsNewestFirst(
  reviews: readonly StrengthReview[],
): readonly StrengthReview[] {
  return reviews
    .filter((review) => review.deletedAt === null)
    .slice()
    .sort((left, right) => {
      if (left.date !== right.date) {
        return left.date < right.date ? 1 : -1;
      }
      if (left.reviewedAt !== right.reviewedAt) {
        return left.reviewedAt < right.reviewedAt ? 1 : -1;
      }
      return left.id < right.id ? 1 : -1;
    });
}
