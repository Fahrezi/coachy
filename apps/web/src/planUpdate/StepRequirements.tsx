import type { ReactElement } from 'react';

import { formatDuration } from '@coach/shared';

import { Card } from '../components/ui/card';
import { InfoTip } from '../components/ui/InfoTip';
import { formatNumber, formatPace } from '../ui/formatters';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';
import type { GoalInput } from '../onboarding/types';
import type { PlanUpdatePreview } from './types';

const TEXT = UI_TRANSLATION_EN.planUpdate;

export type RequirementsState = 'ok' | 'error' | 'nobaseline';

export interface StepRequirementsProps {
  readonly preview: PlanUpdatePreview | null;
  readonly state: RequirementsState;
  readonly goal: GoalInput | null;
}

export function StepRequirements({ preview, state, goal }: StepRequirementsProps): ReactElement {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold text-[var(--foreground)]">
        {TEXT.requirements.heading}
      </h2>
      <p className="text-base text-[var(--muted-foreground)]">{TEXT.requirements.intro}</p>

      {state === 'error' ? (
        <p role="alert" className="text-base text-[var(--destructive)]">
          {TEXT.requirements.computeError}
        </p>
      ) : null}

      {state === 'nobaseline' ? (
        <p role="alert" className="text-base text-[var(--destructive)]">
          {TEXT.requirements.noBaseline}
        </p>
      ) : null}

      {state === 'ok' && preview !== null ? (
        <>
          <Card className="flex flex-col gap-2 p-4">
            <h3 className="text-base font-semibold text-[var(--foreground)]">
              {TEXT.requirements.youAreHere}
            </h3>
            <div className="flex flex-wrap items-center gap-1">
              <p className="text-base text-[var(--foreground)]">
                {`${TEXT.requirements.currentVdot}: ${formatNumber(preview.fitness.baseline.vdot, 1)}`}
              </p>
              <InfoTip term="vdot" />
            </div>
            <p className="text-sm text-[var(--muted-foreground)]">
              {preview.fitness.baseline.confidence === 'measured'
                ? TEXT.requirements.confidenceMeasured
                : TEXT.requirements.confidenceStale}
            </p>
          </Card>

          <Card className="flex flex-col gap-2 p-4">
            <h3 className="text-base font-semibold text-[var(--foreground)]">
              {TEXT.requirements.youWant}
            </h3>
            {goal === null ? null : (
              <p className="text-sm text-[var(--foreground)]">
                {formatUiText(TEXT.requirements.expectedTime, {
                  time: formatDuration(goal.time_s),
                })}
              </p>
            )}
            {goal?.bGoalTimeS === undefined ? null : (
              <p className="text-sm text-[var(--muted-foreground)]">
                {formatUiText(TEXT.requirements.backupGoal, {
                  time: formatDuration(goal.bGoalTimeS),
                })}
              </p>
            )}
            <p className="text-sm text-[var(--muted-foreground)]">
              {formatUiText(TEXT.requirements.goalVdot, {
                value: formatNumber(preview.fitness.feasibility.goalVdot, 1),
              })}
            </p>
            <p className="text-sm text-[var(--muted-foreground)]">
              {formatUiText(TEXT.requirements.neededGain, {
                value: formatNumber(preview.fitness.feasibility.neededGain, 2),
              })}
            </p>
            <p className="text-sm text-[var(--muted-foreground)]">
              {formatUiText(TEXT.requirements.neededRate, {
                value: formatNumber(preview.fitness.feasibility.neededRate, 2),
              })}
            </p>
            <div className="flex flex-wrap items-center gap-1">
              <p className="text-base font-medium text-[var(--foreground)]">
                {formatUiText(TEXT.requirements.feasibility, {
                  label: TEXT.requirements.labels[preview.fitness.feasibility.label],
                })}
              </p>
              <InfoTip term="feasibility" />
            </div>
            {preview.fitness.warnings.includes('stale_fitness') ? (
              <p className="text-sm text-[var(--destructive)]">{TEXT.requirements.staleWarning}</p>
            ) : null}
            {preview.fitness.warnings.includes('goal_borderline') ? (
              <p className="text-sm text-[var(--destructive)]">
                {TEXT.requirements.feasibleWarning}
              </p>
            ) : null}
            {preview.fitness.warnings.includes('goal_unlikely') ? (
              <p className="text-sm text-[var(--destructive)]">
                {TEXT.requirements.unlikelyWarning}
              </p>
            ) : null}
          </Card>

          <Card className="flex flex-col gap-3 p-4">
            <h3 className="text-base font-semibold text-[var(--foreground)]">
              {TEXT.requirements.whatYouNeed}
            </h3>
            <p className="text-base text-[var(--foreground)]">
              {formatUiText(TEXT.requirements.summary, {
                rate: formatNumber(preview.fitness.feasibility.neededRate, 2),
                weeks: String(preview.fitness.weeksAvailable),
                goal: formatNumber(preview.fitness.feasibility.goalVdot, 1),
              })}
            </p>
            {preview.compressedPlan ? (
              <p className="text-sm text-[var(--destructive)]">{TEXT.requirements.compressed}</p>
            ) : null}

            <h4 className="text-sm font-semibold text-[var(--foreground)]">
              {TEXT.requirements.pacesHeading}
            </h4>
            <ul className="flex flex-col gap-1">
              <li className="flex flex-wrap items-center gap-1 text-sm text-[var(--muted-foreground)]">
                <span>
                  {formatUiText(TEXT.requirements.easyPace, {
                    fast: formatPace(preview.fitness.paces.easyFast),
                    slow: formatPace(preview.fitness.paces.easySlow),
                  })}
                </span>
                <InfoTip term="easyPace" />
              </li>
              <li className="flex flex-wrap items-center gap-1 text-sm text-[var(--muted-foreground)]">
                <span>
                  {formatUiText(TEXT.requirements.marathonPace, {
                    pace: formatPace(preview.fitness.paces.marathon),
                  })}
                </span>
                <InfoTip term="marathonPace" />
              </li>
              <li className="flex flex-wrap items-center gap-1 text-sm text-[var(--muted-foreground)]">
                <span>
                  {formatUiText(TEXT.requirements.thresholdPace, {
                    pace: formatPace(preview.fitness.paces.threshold),
                  })}
                </span>
                <InfoTip term="thresholdPace" />
              </li>
              <li className="flex flex-wrap items-center gap-1 text-sm text-[var(--muted-foreground)]">
                <span>
                  {formatUiText(TEXT.requirements.intervalPace, {
                    pace: formatPace(preview.fitness.paces.interval),
                  })}
                </span>
                <InfoTip term="intervalPace" />
              </li>
              <li className="flex flex-wrap items-center gap-1 text-sm text-[var(--muted-foreground)]">
                <span>
                  {formatUiText(TEXT.requirements.repetitionPace, {
                    pace: formatPace(preview.fitness.paces.repetition),
                  })}
                </span>
                <InfoTip term="repetitionPace" />
              </li>
            </ul>

            <div className="flex flex-wrap items-center gap-1">
              <h4 className="text-sm font-semibold text-[var(--foreground)]">
                {TEXT.requirements.volumeHeading}
              </h4>
              <InfoTip term="weeklyVolume" />
            </div>
            {preview.readiness === null ? (
              <p className="text-sm text-[var(--muted-foreground)]">
                {TEXT.requirements.readinessUnavailable}
              </p>
            ) : (
              <ul className="flex flex-col gap-1 text-sm text-[var(--muted-foreground)]">
                <li>
                  {preview.readiness.volumeReady
                    ? TEXT.requirements.volumeReady
                    : formatUiText(TEXT.requirements.volumeGap, {
                        weeks: String(preview.readiness.volumeMissingWeeks),
                      })}
                </li>
                <li>
                  {preview.readiness.longRunReady
                    ? TEXT.requirements.longRunReady
                    : formatUiText(TEXT.requirements.longRunGap, {
                        weeks: String(preview.readiness.longRunMissingWeeks),
                      })}
                </li>
              </ul>
            )}
          </Card>

          <Card className="flex flex-col gap-2 p-4">
            <h3 className="text-base font-semibold text-[var(--foreground)]">
              {TEXT.requirements.bGoalHeading}
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="text-[var(--muted-foreground)]">
                    <th scope="col" className="py-1 pr-2 font-medium">
                      {TEXT.requirements.bGoalRate}
                    </th>
                    <th scope="col" className="py-1 pr-2 font-medium">
                      {TEXT.requirements.bGoalHalf}
                    </th>
                    <th scope="col" className="py-1 font-medium">
                      {TEXT.requirements.bGoalMarathon}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {preview.fitness.feasibility.bGoalTable.map((row) => (
                    <tr key={row.ratePerWeek}>
                      <td className="py-1 pr-2">{formatNumber(row.ratePerWeek, 2)}</td>
                      <td className="py-1 pr-2">{formatDuration(row.halfTime_s)}</td>
                      <td className="py-1">{formatDuration(row.marathonTime_s)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          <p className="text-sm text-[var(--muted-foreground)]">{TEXT.computedNote}</p>
        </>
      ) : null}
    </section>
  );
}
