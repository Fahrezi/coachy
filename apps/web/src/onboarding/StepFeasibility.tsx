import { AlertTriangle, CheckCircle2, TrendingUp } from 'lucide-react';
import type { ReactElement } from 'react';

import { useDistanceUnits } from '../app/services';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Card } from '../components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../components/ui/table';
import type { FeasibilityView, FeasibilityWarningCode } from './derivations';
import { formatDistanceKm, formatNumber, formatPace, type DistanceUnits } from '../ui/formatters';
import { formatTimeDisplay } from '../fitness/profileForm';
import { UI_TRANSLATION_EN, formatUiText } from '../ui/translation';

const TONE_CLASS = {
  realistic: 'border-[var(--success-border)] bg-[var(--success-surface)] text-[var(--success)]',
  ambitious: 'border-[var(--warning-border)] bg-[var(--warning-surface)] text-[var(--warning)]',
  unlikely: 'border-[var(--danger-border)] bg-[var(--danger-surface)] text-[var(--danger)]',
} as const;

function distanceLabel(distance_m: number, units: DistanceUnits): string {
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

  return `${labels.distanceGoal} (${formatDistanceKm(distance_m, units)})`;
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
  const units = useDistanceUnits();

  return (
    <section className="flex flex-col gap-[var(--form-section-gap)]">
      <div className="flex flex-col gap-2">
        <h2 className="text-[length:var(--font-size-heading)] font-extrabold leading-tight tracking-[var(--tracking-display)] text-[var(--foreground)]">
          {text.heading}
        </h2>
        <p className="text-[length:var(--font-size-body)] text-[var(--muted-foreground)]">
          {text.intro}
        </p>
      </div>

      {view === null ? (
        <div className="flex flex-col gap-2">
          <p role="alert" className="text-base text-[var(--danger)]">
            {failure === 'noBaseline' ? text.errorNoBaseline : text.errorInvalid}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="secondary" onClick={onBackToGoal}>
              {text.backToGoal}
            </Button>
            <Button type="button" variant="secondary" onClick={onBackToFitness}>
              {text.backToFitness}
            </Button>
          </div>
        </div>
      ) : (
        <>
          <table className="w-full border-collapse text-left text-base">
            <caption className="sr-only">{text.heading}</caption>
            <tbody>
              <tr>
                <th
                  scope="row"
                  className="py-3 pr-4 align-top text-sm font-normal text-[var(--muted-foreground)]"
                >
                  {text.currentVdot}
                </th>
                <td className="py-3 align-top font-medium tabular-nums text-[var(--foreground)]">
                  {formatNumber(view.baseline.vdot, 1)}
                </td>
              </tr>
              <tr>
                <th
                  scope="row"
                  className="py-3 pr-4 align-top text-sm font-normal text-[var(--muted-foreground)]"
                >
                  {text.confidenceLabel}
                </th>
                <td className="py-3 align-top">
                  <Badge
                    variant="outline"
                    className={
                      view.baseline.confidence === 'measured'
                        ? TONE_CLASS.realistic
                        : TONE_CLASS.ambitious
                    }
                  >
                    {view.baseline.confidence === 'measured' ? (
                      <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                    ) : (
                      <AlertTriangle aria-hidden="true" className="h-3.5 w-3.5" />
                    )}
                    {view.baseline.confidence === 'measured'
                      ? text.confidenceMeasured
                      : text.confidenceStale}
                  </Badge>
                </td>
              </tr>
              <tr>
                <th
                  scope="row"
                  className="py-3 pr-4 align-top text-sm font-normal text-[var(--muted-foreground)]"
                >
                  {text.easyRangeLabel}
                </th>
                <td className="py-3 align-top font-medium tabular-nums text-[var(--foreground)]">
                  {formatUiText(text.easyRangeValue, {
                    slow: formatPace(view.paces.easySlow),
                    fast: formatPace(view.paces.easyFast),
                  })}
                </td>
              </tr>
              <tr>
                <th
                  scope="row"
                  className="py-3 pr-4 align-top text-sm font-normal text-[var(--muted-foreground)]"
                >
                  {text.goalVdotLabel}
                </th>
                <td className="py-3 align-top font-medium tabular-nums text-[var(--foreground)]">
                  {formatNumber(view.feasibility.goalVdot, 1)}
                </td>
              </tr>
              <tr>
                <th
                  scope="row"
                  className="py-3 pr-4 align-top text-sm font-normal text-[var(--muted-foreground)]"
                >
                  {text.neededGainLabel}
                </th>
                <td className="py-3 align-top font-medium tabular-nums text-[var(--foreground)]">
                  {formatNumber(view.feasibility.neededGain, 2)}
                </td>
              </tr>
              <tr>
                <th
                  scope="row"
                  className="py-3 pr-4 align-top text-sm font-normal text-[var(--muted-foreground)]"
                >
                  {text.neededRateLabel}
                </th>
                <td className="py-3 align-top font-medium tabular-nums text-[var(--foreground)]">
                  {formatNumber(view.feasibility.neededRate, 2)} {text.neededRateUnit}
                </td>
              </tr>
              <tr>
                <th
                  scope="row"
                  className="py-3 pr-4 align-top text-sm font-normal text-[var(--muted-foreground)]"
                >
                  {text.labelLabel}
                </th>
                <td className="py-3 align-top">
                  <Badge variant="outline" className={TONE_CLASS[view.feasibility.label]}>
                    {view.feasibility.label === 'realistic' ? (
                      <CheckCircle2 aria-hidden="true" className="h-3.5 w-3.5" />
                    ) : view.feasibility.label === 'ambitious' ? (
                      <AlertTriangle aria-hidden="true" className="h-3.5 w-3.5" />
                    ) : (
                      <TrendingUp aria-hidden="true" className="h-3.5 w-3.5" />
                    )}
                    {text.labels[view.feasibility.label]}
                  </Badge>
                </td>
              </tr>
            </tbody>
          </table>

          <section className="flex flex-col gap-2">
            <h3 className="text-base font-semibold text-[var(--foreground)]">
              {text.predictedHeading}
            </h3>
            <Card className="overflow-hidden">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{text.predictedDistance}</TableHead>
                    <TableHead>{text.predictedTime}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {view.predictions.map((prediction) => (
                    <TableRow key={prediction.distance_m}>
                      <TableCell>{distanceLabel(prediction.distance_m, units)}</TableCell>
                      <TableCell className="tabular-nums">
                        {formatTimeDisplay(prediction.time_s)}
                      </TableCell>
                    </TableRow>
                  ))}
                  {view.goalDistancePrediction === null ? null : (
                    <TableRow>
                      <TableCell>
                        {distanceLabel(view.goalDistancePrediction.distance_m, units)}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {formatTimeDisplay(view.goalDistancePrediction.time_s)}
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </Card>
            <p className="text-sm text-[var(--muted-foreground)]">{text.caution}</p>
          </section>

          <section className="flex flex-col gap-2">
            <h3 className="text-base font-semibold text-[var(--foreground)]">
              {text.bGoalHeading}
            </h3>
            <p className="text-sm text-[var(--muted-foreground)]">
              {formatUiText(text.bGoalCaption, { weeks: String(view.weeksAvailable) })}
            </p>
            <Card className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="whitespace-nowrap">{text.bGoalRate}</TableHead>
                    <TableHead className="whitespace-nowrap">
                      {formatUiText(text.bGoalVdot, { weeks: String(view.weeksAvailable) })}
                    </TableHead>
                    <TableHead className="whitespace-nowrap">{text.distance5k}</TableHead>
                    <TableHead className="whitespace-nowrap">{text.distance10k}</TableHead>
                    <TableHead className="whitespace-nowrap">{text.bGoalHalf}</TableHead>
                    <TableHead className="whitespace-nowrap">{text.bGoalMarathon}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {view.feasibility.bGoalTable.map((row) => (
                    <TableRow key={row.ratePerWeek}>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {formatNumber(row.ratePerWeek, 2)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {formatNumber(row.vdotAfterWeeks, 1)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {formatTimeDisplay(row.fiveKTime_s)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {formatTimeDisplay(row.tenKTime_s)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {formatTimeDisplay(row.halfTime_s)}
                      </TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums">
                        {formatTimeDisplay(row.marathonTime_s)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </Card>
          </section>

          {view.warnings.length > 0 ? (
            <section className="flex flex-col gap-2">
              <h3 className="text-base font-semibold text-[var(--foreground)]">
                {text.warningsHeading}
              </h3>
              <ul className="list-disc pl-5 text-base text-[var(--warning)]">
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
