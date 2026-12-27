import type { ReactElement } from 'react';

import type { InsightReasonCode, PlanActual, RaceTimeEstimate } from '@coach/fitness';
import { formatDuration } from '@coach/shared';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../components/ui/card';
import { formatDistanceKm, formatNumber, formatPace } from '../ui/formatters';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';

const TEXT = UI_TRANSLATION_EN.dashboard.expectedTimes;

function distanceLabel(distanceM: number): string {
  switch (distanceM) {
    case 5000:
      return TEXT.distance5k;
    case 10000:
      return TEXT.distance10k;
    case 21097.5:
      return TEXT.distanceHalf;
    case 42195:
      return TEXT.distanceMarathon;
    default:
      return `${formatNumber(distanceM / 1000)} km`;
  }
}

function confidenceLabel(confidence: RaceTimeEstimate['confidence']): string {
  switch (confidence) {
    case 'high':
      return TEXT.confidenceHigh;
    case 'medium':
      return TEXT.confidenceMedium;
    default:
      return TEXT.confidenceLow;
  }
}

export interface ExpectedTimesCardProps {
  readonly estimate: RaceTimeEstimate | null;
  readonly actualAvg: PlanActual | null;
}

/**
 * Expected race times from the current VDOT plus rolling actual sessions, paired with the
 * actual-vs-planned average. Presentation only; all numbers come from `@coach/fitness`.
 */
export function ExpectedTimesCard({
  estimate,
  actualAvg,
}: ExpectedTimesCardProps): ReactElement {
  return (
    <Card className="w-full min-w-0">
      <CardHeader>
        <CardTitle>{TEXT.heading}</CardTitle>
        {estimate === null ? null : (
          <CardDescription>
            {formatUiText(TEXT.summary, {
              vdot: formatNumber(estimate.vdotEstimate),
              confidence: confidenceLabel(estimate.confidence),
            })}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {estimate === null ? (
          <p className="text-sm text-[var(--muted-foreground)]">{TEXT.empty}</p>
        ) : (
          <>
            <dl className="grid w-full grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-sm">
              {estimate.times.map((item) => (
                <div key={item.distanceM} className="contents">
                  <dt className="font-medium text-[var(--foreground)]">
                    {distanceLabel(item.distanceM)}
                  </dt>
                  <dd className="text-right tabular-nums text-[var(--foreground)]">
                    {formatDuration(item.timeS)}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="text-sm text-[var(--muted-foreground)]">
              {[...new Set(estimate.reasons)]
                .map((code: InsightReasonCode) => TEXT.reasons[code])
                .join(' ')}
            </p>
          </>
        )}
        <p className="text-sm text-[var(--muted-foreground)]">
          {actualAvg === null
            ? TEXT.actualAverageEmpty
            : [
                actualAvg.actualAvgPaceSecPerKm === null
                  ? null
                  : formatUiText(TEXT.actualAveragePace, {
                      pace: formatPace(actualAvg.actualAvgPaceSecPerKm),
                      count: String(actualAvg.sessionCount),
                    }),
                formatUiText(TEXT.actualAverageDistance, {
                  distance: formatDistanceKm(actualAvg.actualDistanceM / actualAvg.sessionCount),
                }),
              ]
                .filter((line): line is string => line !== null)
                .join(' ')}
        </p>
        {estimate === null ? null : (
          <p className="text-xs text-[var(--muted-foreground)]">{TEXT.footnote}</p>
        )}
      </CardContent>
    </Card>
  );
}
