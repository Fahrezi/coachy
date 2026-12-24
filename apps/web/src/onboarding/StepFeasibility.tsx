import type { ReactElement } from 'react';

import type { FeasibilityView, FeasibilityWarningCode } from './derivations';
import { formatDistanceKm, formatNumber, formatPace } from '../ui/formatters';
import { formatTimeDisplay } from '../fitness/profileForm';
import { UI_TRANSLATION_EN, formatUiText } from '../ui/translation';

const SECONDARY_BUTTON_CLASS =
  'min-h-11 rounded border border-slate-300 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-slate-100 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800';

function distanceLabel(distance_m: number): string {
  const labels = UI_TRANSLATION_EN.onboarding.feasibility;

  if (Math.abs(distance_m - 5000) < 0.5) {
    return labels.distance5k;
  }

  if (Math.abs(distance_m - 10000) < 0.5) {
    return labels.distance10k;
  }

  if (Math.abs(distance_m - 21097.5) < 0.5) {
    return labels.distanceHalf;
  }

  if (Math.abs(distance_m - 42195) < 0.5) {
    return labels.distanceMarathon;
  }

  return `${labels.distanceGoal} (${formatDistanceKm(distance_m)})`;
}

function warningText(code: FeasibilityWarningCode): string {
  const labels = UI_TRANSLATION_EN.onboarding.feasibility;

  switch (code) {
    case 'stale_fitness':
      return labels.warningStale;
    case 'goal_unlikely':
      return labels.warningUnlikely;
    case 'goal_borderline':
      return labels.warningAmbitious;
    default:
      return formatUiText(labels.warningUnknown, { code });
  }
}

export interface StepFeasibilityProps {
  readonly view: FeasibilityView | null;
  readonly failure: 'none' | 'noBaseline' | 'invalid';
  readonly onBackToGoal: () => void;
  readonly onBackToFitness: () => void;
}

/** Wizard step 4: the read-only feasibility result, every value from `@coach/fitness`. */
export function StepFeasibility({
  view,
  failure,
  onBackToGoal,
  onBackToFitness,
}: StepFeasibilityProps): ReactElement {
  const text = UI_TRANSLATION_EN.onboarding.feasibility;

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">{text.heading}</h2>
      <p className="text-base text-slate-700 dark:text-slate-300">{text.intro}</p>

      {view === null ? (
        <div className="flex flex-col gap-2">
          <p role="alert" className="text-base text-amber-800 dark:text-amber-300">
            {failure === 'noBaseline' ? text.errorNoBaseline : text.errorInvalid}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={onBackToGoal} className={SECONDARY_BUTTON_CLASS}>
              {text.backToGoal}
            </button>
            <button type="button" onClick={onBackToFitness} className={SECONDARY_BUTTON_CLASS}>
              {text.backToFitness}
            </button>
          </div>
        </div>
      ) : (
        <>
          <dl className="flex flex-col gap-1 text-base">
            <dt className="font-medium text-slate-800 dark:text-slate-200">{text.currentVdot}</dt>{' '}
            <dd className="text-slate-900 dark:text-slate-100">
              {formatNumber(view.baseline.vdot, 1)}
            </dd>{' '}
            <dt className="font-medium text-slate-800 dark:text-slate-200">
              {text.confidenceLabel}
            </dt>{' '}
            <dd className="text-slate-900 dark:text-slate-100">
              {view.baseline.confidence === 'measured'
                ? text.confidenceMeasured
                : text.confidenceStale}
            </dd>{' '}
            <dt className="font-medium text-slate-800 dark:text-slate-200">
              {text.easyRangeLabel}
            </dt>{' '}
            <dd className="text-slate-900 dark:text-slate-100">
              {formatUiText(text.easyRangeValue, {
                slow: formatPace(view.paces.easySlow),
                fast: formatPace(view.paces.easyFast),
              })}
            </dd>{' '}
            <dt className="font-medium text-slate-800 dark:text-slate-200">{text.goalVdotLabel}</dt>{' '}
            <dd className="text-slate-900 dark:text-slate-100">
              {formatNumber(view.feasibility.goalVdot, 1)}
            </dd>{' '}
            <dt className="font-medium text-slate-800 dark:text-slate-200">
              {text.neededGainLabel}
            </dt>{' '}
            <dd className="text-slate-900 dark:text-slate-100">
              {formatNumber(view.feasibility.neededGain, 2)}
            </dd>{' '}
            <dt className="font-medium text-slate-800 dark:text-slate-200">
              {text.neededRateLabel}
            </dt>{' '}
            <dd className="text-slate-900 dark:text-slate-100">
              {formatNumber(view.feasibility.neededRate, 2)} {text.neededRateUnit}
            </dd>{' '}
            <dt className="font-medium text-slate-800 dark:text-slate-200">{text.labelLabel}</dt>{' '}
            <dd className="flex items-center gap-2 text-slate-900 dark:text-slate-100">
              <span aria-hidden="true">{text.labelIcons[view.feasibility.label]}</span>
              <span>{text.labels[view.feasibility.label]}</span>
            </dd>
          </dl>

          <section className="flex flex-col gap-2">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {text.predictedHeading}
            </h3>
            <ul className="flex flex-col gap-1 text-base text-slate-900 dark:text-slate-100">
              {view.predictions.map((prediction) => (
                <li key={prediction.distance_m}>
                  {distanceLabel(prediction.distance_m)}: {formatTimeDisplay(prediction.time_s)}
                </li>
              ))}
              {view.goalDistancePrediction === null ? null : (
                <li>
                  {distanceLabel(view.goalDistancePrediction.distance_m)}:{' '}
                  {formatTimeDisplay(view.goalDistancePrediction.time_s)}
                </li>
              )}
            </ul>
            <p className="text-sm text-slate-700 dark:text-slate-300">{text.caution}</p>
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {text.bGoalHeading}
            </h3>
            <div className="overflow-x-auto">
              <table className="min-w-full text-left text-sm text-slate-900 dark:text-slate-100">
                <caption className="pb-1 text-left text-sm text-slate-700 dark:text-slate-300">
                  {formatUiText(text.bGoalCaption, { weeks: String(view.weeksAvailable) })}
                </caption>
                <thead>
                  <tr>
                    <th scope="col">{text.bGoalRate}</th>
                    <th scope="col">
                      {formatUiText(text.bGoalVdot, { weeks: String(view.weeksAvailable) })}
                    </th>
                    <th scope="col">{text.distance5k}</th>
                    <th scope="col">{text.distance10k}</th>
                    <th scope="col">{text.bGoalHalf}</th>
                    <th scope="col">{text.bGoalMarathon}</th>
                  </tr>
                </thead>
                <tbody>
                  {view.feasibility.bGoalTable.map((row) => (
                    <tr key={row.ratePerWeek}>
                      <td>{formatNumber(row.ratePerWeek, 2)}</td>
                      <td>{formatNumber(row.vdotAfterWeeks, 1)}</td>
                      <td>{formatTimeDisplay(row.fiveKTime_s)}</td>
                      <td>{formatTimeDisplay(row.tenKTime_s)}</td>
                      <td>{formatTimeDisplay(row.halfTime_s)}</td>
                      <td>{formatTimeDisplay(row.marathonTime_s)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {view.warnings.length > 0 ? (
            <section className="flex flex-col gap-2">
              <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {text.warningsHeading}
              </h3>
              <ul className="list-disc pl-5 text-base text-amber-800 dark:text-amber-300">
                {view.warnings.map((code) => (
                  <li key={code}>{warningText(code)}</li>
                ))}
              </ul>
            </section>
          ) : null}
        </>
      )}
    </section>
  );
}
