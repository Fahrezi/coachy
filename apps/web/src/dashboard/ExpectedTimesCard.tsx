import { CalendarDays, ChevronDown, Flag, Target, Trophy } from 'lucide-react';
import type { ReactElement } from 'react';

import type { InsightReasonCode, PlanActual, RaceOutlook, RaceTimeEstimate } from '@coach/fitness';
import { formatDuration } from '@coach/shared';

import { useDistanceUnits } from '../app/services';
import { AppLink } from '../components/AppLink';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../components/ui/card';
import { InfoTip } from '../components/ui/InfoTip';
import {
  formatDistanceKm,
  formatFriendlyDate,
  formatNumber,
  formatPace,
  type DistanceUnits,
} from '../ui/formatters';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';

const TEXT = UI_TRANSLATION_EN.dashboard.expectedTimes;

function distanceLabel(distanceM: number, units: DistanceUnits): string {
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
      return formatDistanceKm(distanceM, units);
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

function gapLabel(gapSeconds: number): string {
  if (gapSeconds === 0) {
    return TEXT.gapEven;
  }
  if (gapSeconds > 0) {
    return formatUiText(TEXT.gapSlower, { gap: formatDuration(gapSeconds) });
  }
  return formatUiText(TEXT.gapFaster, { gap: formatDuration(Math.abs(gapSeconds)) });
}

export interface ExpectedTimesCardProps {
  readonly estimate: RaceTimeEstimate | null;
  readonly actualAvg: PlanActual | null;
  readonly outlook?: RaceOutlook | null;
}

/**
 * Goal-first race outlook: target vs current expected time, countdown, goal check, VDOT with
 * explanation and other distances. Presentation only; all numbers come from `@coach/fitness`.
 */
export function ExpectedTimesCard({
  estimate,
  actualAvg,
  outlook = null,
}: ExpectedTimesCardProps): ReactElement {
  const units = useDistanceUnits();

  return (
    <Card className="w-full min-w-0">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Trophy aria-hidden="true" className="h-5 w-5 text-[var(--primary-strong)]" />
          {TEXT.heading}
        </CardTitle>
        {estimate === null ? null : (
          <div className="flex flex-wrap items-center gap-1">
            <CardDescription>
              {formatUiText(TEXT.summary, {
                vdot: formatNumber(estimate.vdotEstimate),
                confidence: confidenceLabel(estimate.confidence),
              })}
            </CardDescription>
            <InfoTip term="vdot" />
          </div>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        {estimate === null ? (
          <>
            <p className="text-sm text-[var(--muted-foreground)]">{TEXT.empty}</p>
            <div className="flex flex-wrap gap-2">
              <Button
                asChild
                size="sm"
                className="focus-visible:outline-2 active:opacity-90 disabled:opacity-50"
              >
                <AppLink to="/fitness">{TEXT.emptyAction}</AppLink>
              </Button>
              <Button
                asChild
                size="sm"
                variant="secondary"
                className="focus-visible:outline-2 active:opacity-90 disabled:opacity-50"
              >
                <AppLink to="/plan/update">{TEXT.emptyPlanAction}</AppLink>
              </Button>
            </div>
          </>
        ) : (
          <>
            {outlook === null ? null : (
              <div className="flex flex-col gap-2 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--card)] p-3 tabular-nums">
                <div className="flex flex-wrap items-center gap-2">
                  <Flag aria-hidden="true" className="h-4 w-4 text-[var(--primary-strong)]" />
                  <p className="text-lg font-semibold text-[var(--foreground)]">
                    {formatUiText(TEXT.goalSummary, {
                      distance: distanceLabel(outlook.goalDistanceM, units),
                      time: formatDuration(outlook.goalTimeS),
                    })}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--muted-foreground)]">
                  <CalendarDays aria-hidden="true" className="h-4 w-4" />
                  <p>
                    {formatUiText(TEXT.raceDay, {
                      date: formatFriendlyDate(outlook.raceDate),
                    })}{' '}
                    {outlook.daysUntilRace >= 14
                      ? formatUiText(TEXT.weeksToRace, {
                          weeks: String(outlook.weeksAvailable),
                        })
                      : formatUiText(TEXT.daysToRace, {
                          days: String(outlook.daysUntilRace),
                        })}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Target aria-hidden="true" className="h-4 w-4 text-[var(--primary-strong)]" />
                  <p className="text-xl font-semibold text-[var(--foreground)]">
                    {formatUiText(TEXT.nowExpected, {
                      time: formatDuration(outlook.predictedGoalTimeS ?? 0),
                    })}
                  </p>
                </div>
                <p className="text-sm text-[var(--primary-strong)]">
                  {gapLabel(outlook.gapToGoalS ?? 0)}
                </p>
                <p className="text-sm text-[var(--muted-foreground)]">
                  {formatUiText(TEXT.goalCheck, {
                    label: TEXT.feasibility[outlook.feasibility.label],
                  })}
                  {outlook.bGoalTimeS === null
                    ? null
                    : ` ${formatUiText(TEXT.bGoal, { time: formatDuration(outlook.bGoalTimeS) })}`}
                </p>
              </div>
            )}

            {outlook === null ? (
              <dl className="grid w-full grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-sm">
                {estimate.times.map((item) => (
                  <div key={item.distanceM} className="contents">
                    <dt className="font-medium text-[var(--foreground)]">
                      {distanceLabel(item.distanceM, units)}
                    </dt>
                    <dd className="text-right tabular-nums text-[var(--foreground)]">
                      {formatDuration(item.timeS)}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : (
              <details className="w-full">
                <summary className="flex min-h-11 cursor-pointer items-center gap-1 text-sm font-medium text-[var(--foreground)]">
                  <ChevronDown aria-hidden="true" className="h-4 w-4" />
                  {TEXT.otherDistances}
                </summary>
                <dl className="mt-1 grid w-full grid-cols-[1fr_auto] gap-x-3 gap-y-1 text-sm">
                  {estimate.times.map((item) => (
                    <div key={item.distanceM} className="contents">
                      <dt className="font-medium text-[var(--foreground)]">
                        {distanceLabel(item.distanceM, units)}
                      </dt>
                      <dd className="text-right tabular-nums text-[var(--foreground)]">
                        {formatDuration(item.timeS)}
                      </dd>
                    </div>
                  ))}
                </dl>
              </details>
            )}

            <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-[var(--muted-foreground)]">
              {[...new Set(estimate.reasons)].map((code: InsightReasonCode) => (
                <li key={code}>{TEXT.reasons[code]}</li>
              ))}
            </ul>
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
                  distance: formatDistanceKm(
                    actualAvg.actualDistanceM / actualAvg.sessionCount,
                    units,
                  ),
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
