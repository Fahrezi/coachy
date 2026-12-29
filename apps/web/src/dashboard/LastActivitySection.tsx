import type { ReactElement } from 'react';

import { formatDuration, type Activity, type RunReview } from '@coach/shared';

import { useDistanceUnits } from '../app/services';
import { InfoTip } from '../components/ui/InfoTip';
import { formatDistanceKm, formatNumber } from '../ui/formatters';
import { EmptyLine } from '../ui/states';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';

/**
 * The Home "Last activity" section (REQ-F03-6 b): the most recent stored activity with its date,
 * distance, duration and average heart rate, the RPE of its review when one exists, and a link to
 * `/activity/<id>`.
 */
const TEXT = UI_TRANSLATION_EN;

export interface LastActivitySectionProps {
  readonly activity: Activity | null;
  readonly review: RunReview | null;
}

function activityHref(activityId: string): string {
  return `/activity/${encodeURIComponent(activityId)}`;
}

export function LastActivitySection({ activity, review }: LastActivitySectionProps): ReactElement {
  const units = useDistanceUnits();
  const reviewRpe = review === null ? null : review.rpe;

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xl font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
        {TEXT.dashboard.lastActivityHeading}
      </h2>
      {activity === null ? (
        <EmptyLine text={TEXT.dashboard.lastActivityEmpty} />
      ) : (
        <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] flex flex-col gap-1 p-3">
          <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
            {formatUiText(TEXT.dashboard.activityDate, { date: activity.localDate })}
          </p>
          <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
            {formatUiText(TEXT.dashboard.activityDistance, {
              distance: formatDistanceKm(activity.distanceM, units),
            })}
          </p>
          <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
            {formatUiText(TEXT.dashboard.activityDuration, {
              duration: formatDuration(activity.movingTimeS),
            })}
          </p>
          <div className="flex flex-wrap items-center gap-1">
            <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
              {formatUiText(TEXT.dashboard.activityAvgHr, {
                value:
                  activity.avgHr === null
                    ? TEXT.engine.none
                    : formatUiText(TEXT.dashboard.hrValue, {
                        value: formatNumber(activity.avgHr, 0),
                      }),
              })}
            </p>
            <InfoTip term="heartRate" />
          </div>
          {reviewRpe === null ? null : (
            <div className="flex flex-wrap items-center gap-1">
              <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
                {formatUiText(TEXT.dashboard.activityRpe, { value: String(reviewRpe) })}
              </p>
              <InfoTip term="rpe" />
            </div>
          )}
          <a
            className="inline-flex min-h-11 items-center rounded text-sm font-medium text-[var(--foreground)] underline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-current"
            href={activityHref(activity.id)}
          >
            {TEXT.dashboard.activityLink}
          </a>
        </div>
      )}
    </section>
  );
}
