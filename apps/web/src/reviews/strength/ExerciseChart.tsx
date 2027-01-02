import { useId, type ReactElement } from 'react';

import { isValidLocalDate, type StrengthSet } from '@coach/shared';

import { Card } from '../../components/ui/card';
import { REVIEW_UI_EN, formatReviewUi } from '../translation';
import { exerciseName } from './templates';

/**
 * The per-exercise weight/reps progress chart (Review §7C, REQ-F04-6, AC-F04-6).
 *
 * Hand-written inline SVG — no chart dependency, no interaction — plotting the heaviest completed
 * set's weight (kg) and the highest reps over sessions, ascending by local date. Both series are
 * named in visible text and in the accessible summary (`<title>`/`<desc>`), and the markers use
 * different shapes as well as a line, so nothing is conveyed by colour alone. An empty state is
 * shown when there is no logged session, and the SVG uses a fluid 300-unit viewBox (no fixed
 * width above 320 px) so it fits a 375 px screen.
 */
export interface ExerciseChartSession {
  readonly date: string;
  readonly sets: readonly StrengthSet[];
}

export interface ExerciseChartProps {
  readonly sessions: readonly ExerciseChartSession[];
  /** Used for the accessible title; the repository calls the exercise name, never markup. */
  readonly exerciseId?: string;
}

interface ChartPoint {
  readonly date: string;
  readonly weightKg: number;
  readonly reps: number;
}

const VIEW_WIDTH = 300;
const VIEW_HEIGHT = 160;
const PADDING = 16;
const MARKER_RADIUS = 3;

/** The plotted points: sessions with at least one completed set, ascending by date. */
function chartPoints(sessions: readonly ExerciseChartSession[]): readonly ChartPoint[] {
  if (!Array.isArray(sessions)) {
    return [];
  }

  const points: ChartPoint[] = [];

  for (const session of sessions) {
    if (session === null || session === undefined || typeof session !== 'object') {
      continue;
    }

    if (typeof session.date !== 'string' || !isValidLocalDate(session.date)) {
      continue;
    }

    const sets: readonly StrengthSet[] = Array.isArray(session.sets) ? session.sets : [];
    const usable = sets.filter(
      (set) =>
        set !== null &&
        set !== undefined &&
        Number.isFinite(set.weightKg) &&
        Number.isFinite(set.reps) &&
        set.weightKg >= 0 &&
        set.reps >= 0,
    );

    if (usable.length === 0) {
      continue;
    }

    const completed = usable.filter((set) => set.done);
    const plotted = completed.length > 0 ? completed : usable;

    points.push({
      date: session.date,
      weightKg: Math.max(...plotted.map((set) => set.weightKg)),
      reps: Math.max(...plotted.map((set) => set.reps)),
    });
  }

  points.sort((left, right) => (left.date === right.date ? 0 : left.date < right.date ? -1 : 1));

  return points;
}

function xAt(index: number, count: number): number {
  if (count <= 1) {
    return VIEW_WIDTH / 2;
  }

  return PADDING + (index / (count - 1)) * (VIEW_WIDTH - PADDING * 2);
}

function yAt(value: number, min: number, max: number): number {
  const top = PADDING;
  const bottom = VIEW_HEIGHT - PADDING;

  if (max <= min) {
    return (top + bottom) / 2;
  }

  return bottom - ((value - min) / (max - min)) * (bottom - top);
}

function seriesRange(values: readonly number[]): { readonly min: number; readonly max: number } {
  if (values.length === 0) {
    return { min: 0, max: 0 };
  }

  return { min: Math.min(...values), max: Math.max(...values) };
}

function xyList(
  points: readonly ChartPoint[],
  value: (point: ChartPoint) => number,
  range: { readonly min: number; readonly max: number },
): string {
  return points
    .map(
      (point, index) =>
        `${xAt(index, points.length).toFixed(2)},${yAt(value(point), range.min, range.max).toFixed(2)}`,
    )
    .join(' ');
}

export function ExerciseChart({ sessions, exerciseId }: ExerciseChartProps): ReactElement {
  const titleId = useId();
  const descId = useId();
  const points = chartPoints(sessions);
  const label = exerciseId === undefined ? '' : exerciseName(exerciseId);

  if (points.length === 0) {
    return (
      <Card asChild>
        <section className="flex flex-col gap-1 p-4 text-[var(--foreground)]">
          <p className="text-sm text-[var(--muted-foreground)]">
            {REVIEW_UI_EN.exerciseChart.empty}
          </p>
        </section>
      </Card>
    );
  }

  const weightSeries = points.map((point) => point.weightKg);
  const repsSeries = points.map((point) => point.reps);
  const weightRange = seriesRange(weightSeries);
  const repsRange = seriesRange(repsSeries);
  const title = formatReviewUi(REVIEW_UI_EN.exerciseChart.title, { exercise: label });
  const summary = [
    formatReviewUi(REVIEW_UI_EN.exerciseChart.summary, { count: String(points.length) }),
    ...points.map((point) =>
      formatReviewUi(REVIEW_UI_EN.exerciseChart.pointSummary, {
        date: point.date,
        weight: String(point.weightKg),
        reps: String(point.reps),
      }),
    ),
  ].join(' ');

  return (
    <Card asChild>
      <section className="flex flex-col gap-2 p-4 text-[var(--foreground)]">
        <ul className="flex flex-wrap gap-3 text-sm text-[var(--muted-foreground)]">
          <li>{REVIEW_UI_EN.exerciseChart.weightSeries}</li>
          <li>{REVIEW_UI_EN.exerciseChart.repsSeries}</li>
        </ul>

        <svg
          role="img"
          aria-labelledby={`${titleId} ${descId}`}
          viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
          width="100%"
          height="160"
          className="h-40 w-full"
          preserveAspectRatio="none"
        >
          <title id={titleId}>{title}</title>
          <desc id={descId}>{summary}</desc>

          <g data-series="weight">
            <polyline
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              points={xyList(points, (point) => point.weightKg, weightRange)}
            />
            {points.map((point, index) => (
              <circle
                key={`weight-${point.date}-${String(index)}`}
                data-date={point.date}
                data-value={String(point.weightKg)}
                cx={xAt(index, points.length)}
                cy={yAt(point.weightKg, weightRange.min, weightRange.max)}
                r={MARKER_RADIUS}
                fill="currentColor"
              />
            ))}
          </g>

          <g data-series="reps">
            <polyline
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeDasharray="4 3"
              points={xyList(points, (point) => point.reps, repsRange)}
            />
            {points.map((point, index) => (
              <rect
                key={`reps-${point.date}-${String(index)}`}
                data-date={point.date}
                data-value={String(point.reps)}
                x={xAt(index, points.length) - MARKER_RADIUS}
                y={yAt(point.reps, repsRange.min, repsRange.max) - MARKER_RADIUS}
                width={MARKER_RADIUS * 2}
                height={MARKER_RADIUS * 2}
                fill="currentColor"
              />
            ))}
          </g>
        </svg>
      </section>
    </Card>
  );
}
