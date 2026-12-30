import { Activity, CalendarDays, Clock, Gauge, Heart, Ruler } from 'lucide-react';
import type { ReactElement, ReactNode } from 'react';

import { formatDuration, type Activity as ActivityRecord, type RunReview } from '@coach/shared';

import { useDistanceUnits } from '../app/services';
import { AppLink } from '../components/AppLink';
import { Button } from '../components/ui/button';
import { InfoTip } from '../components/ui/InfoTip';
import { formatDistanceKm, formatFriendlyDate, formatNumber } from '../ui/formatters';
import { EmptyLine } from '../ui/states';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';

/**
 * The Home "Last activity" section (REQ-F03-6 b): the most recent stored activity with its date,
 * distance, duration and average heart rate, the RPE of its review when one exists, and a link to
 * `/activity/<id>`.
 */
const TEXT = UI_TRANSLATION_EN;

export interface LastActivitySectionProps {
  readonly activity: ActivityRecord | null;
  readonly review: RunReview | null;
}

function activityHref(activityId: string): string {
  return `/activity/${encodeURIComponent(activityId)}`;
}

function FactRow({
  icon,
  children,
  tip,
}: {
  readonly icon: ReactNode;
  readonly children: ReactNode;
  readonly tip?: ReactNode;
}): ReactElement {
  return (
    <div className="flex items-center gap-2 text-sm text-[var(--muted-foreground)]">
      <span aria-hidden="true" className="text-[var(--muted-foreground)]">
        {icon}
      </span>
      {children}
      {tip === undefined ? null : tip}
    </div>
  );
}

export function LastActivitySection({ activity, review }: LastActivitySectionProps): ReactElement {
  const units = useDistanceUnits();
  const reviewRpe = review === null ? null : review.rpe;

  return (
    <section className="flex flex-col gap-2">
      <h2 className="flex items-center gap-2 text-xl font-semibold text-[var(--foreground)]">
        <Activity aria-hidden="true" className="h-5 w-5 text-[var(--primary-strong)]" />
        {TEXT.dashboard.lastActivityHeading}
      </h2>
      {activity === null ? (
        <EmptyLine text={TEXT.dashboard.lastActivityEmpty} />
      ) : (
        <div className="flex flex-col gap-2 rounded-[var(--radius)] border border-[var(--border)] bg-[var(--card)] p-4 text-[var(--card-foreground)] shadow-[var(--shadow-card)]">
          <FactRow icon={<CalendarDays className="h-4 w-4" />}>
            <p>
              {formatUiText(TEXT.dashboard.activityDate, {
                date: formatFriendlyDate(activity.localDate),
              })}
            </p>
          </FactRow>
          <FactRow icon={<Ruler className="h-4 w-4" />}>
            <p className="tabular-nums">
              {formatUiText(TEXT.dashboard.activityDistance, {
                distance: formatDistanceKm(activity.distanceM, units),
              })}
            </p>
          </FactRow>
          <FactRow icon={<Clock className="h-4 w-4" />}>
            <p className="tabular-nums">
              {formatUiText(TEXT.dashboard.activityDuration, {
                duration: formatDuration(activity.movingTimeS),
              })}
            </p>
          </FactRow>
          <FactRow icon={<Heart className="h-4 w-4" />} tip={<InfoTip term="heartRate" />}>
            <p className="tabular-nums">
              {formatUiText(TEXT.dashboard.activityAvgHr, {
                value:
                  activity.avgHr === null
                    ? TEXT.engine.none
                    : formatUiText(TEXT.dashboard.hrValue, {
                        value: formatNumber(activity.avgHr, 0),
                      }),
              })}
            </p>
          </FactRow>
          {reviewRpe === null ? null : (
            <FactRow icon={<Gauge className="h-4 w-4" />} tip={<InfoTip term="rpe" />}>
              <p className="tabular-nums">
                {formatUiText(TEXT.dashboard.activityRpe, { value: String(reviewRpe) })}
              </p>
            </FactRow>
          )}
          <div className="border-t border-[var(--border)] pt-3">
            <Button asChild variant="secondary" size="sm" className="w-fit">
              <AppLink to={activityHref(activity.id)}>{TEXT.dashboard.activityLink}</AppLink>
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}
