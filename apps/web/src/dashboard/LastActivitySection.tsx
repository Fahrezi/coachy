import type { ReactElement } from 'react';

import { formatDuration, type Activity, type RunReview } from '@coach/shared';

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
  const reviewRpe = review === null ? null : review.rpe;

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
        {TEXT.dashboard.lastActivityHeading}
      </h2>
      {activity === null ? (
        <EmptyLine text={TEXT.dashboard.lastActivityEmpty} />
      ) : (
        <div className="flex flex-col gap-1 rounded border border-slate-200 p-3 dark:border-slate-700">
          <p className="text-sm text-slate-700 dark:text-slate-300">
            {formatUiText(TEXT.dashboard.activityDate, { date: activity.localDate })}
          </p>
          <p className="text-sm text-slate-700 dark:text-slate-300">
            {formatUiText(TEXT.dashboard.activityDistance, {
              distance: formatDistanceKm(activity.distanceM),
            })}
          </p>
          <p className="text-sm text-slate-700 dark:text-slate-300">
            {formatUiText(TEXT.dashboard.activityDuration, {
              duration: formatDuration(activity.movingTimeS),
            })}
          </p>
          <p className="text-sm text-slate-700 dark:text-slate-300">
            {formatUiText(TEXT.dashboard.activityAvgHr, {
              value:
                activity.avgHr === null
                  ? TEXT.engine.none
                  : formatUiText(TEXT.dashboard.hrValue, {
                      value: formatNumber(activity.avgHr, 0),
                    }),
            })}
          </p>
          {reviewRpe === null ? null : (
            <p className="text-sm text-slate-700 dark:text-slate-300">
              {formatUiText(TEXT.dashboard.activityRpe, { value: String(reviewRpe) })}
            </p>
          )}
          <a
            className="inline-flex min-h-11 items-center text-sm font-medium text-slate-900 underline dark:text-slate-100"
            href={activityHref(activity.id)}
          >
            {TEXT.dashboard.activityLink}
          </a>
        </div>
      )}
    </section>
  );
}
