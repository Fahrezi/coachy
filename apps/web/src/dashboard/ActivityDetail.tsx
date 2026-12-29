import { useEffect, useState, type ReactElement } from 'react';

import {
  activitySchema,
  formatDuration,
  paceSecPerKm,
  stripControlChars,
  type Activity,
  type RunReview,
} from '@coach/shared';

import { useDistanceUnits, type AppServices } from '../app/services';
import { ChartFrame } from '../ui/ChartFrame';
import { EmptyLine, ErrorLine, LoadingLine } from '../ui/states';
import { formatDistanceKm, formatNumber, formatPace } from '../ui/formatters';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';
import { BarSeries, DEFAULT_BOX } from './charts';
import { loadActivityById, loadRunReviews, reviewForActivity } from './records';
import { ReviewMarkers, runReviewMarkerFields } from './ReviewMarkers';

/**
 * The Activity detail screen body (REQ-F04-3, REQ-F04-9): summary, laps table, pace and HR
 * charts over laps (hand-drawn SVG in `ChartFrame`, no chart library), the activity `rpe`,
 * `painFlag` and `note` as text, a note editor that writes only the `note` through the adapter
 * (truncated to the schema bound, control characters stripped, `updatedAt` bumped) and the link
 * to the session's review.
 *
 * Unknown id -> one honest not-found line; a stored row that fails `activitySchema` -> the error
 * line with Retry; a failed read -> the error line with Retry. Nothing is logged and free text is
 * rendered as React text.
 */
const TEXT = UI_TRANSLATION_EN;
const NOTE_MAX = 200;

type DetailState =
  | { readonly status: 'loading' }
  | { readonly status: 'error' }
  | { readonly status: 'malformed' }
  | { readonly status: 'unknown' }
  | {
      readonly status: 'ready';
      readonly activity: Activity;
      readonly review: RunReview | null;
      readonly skipped: number;
    };

type NoteState = 'idle' | 'saving' | 'saved' | 'failed';

export interface ActivityDetailProps {
  readonly activityId: string;
  readonly services: AppServices;
}

export function ActivityDetail({ activityId, services }: ActivityDetailProps): ReactElement {
  const [state, setState] = useState<DetailState>({ status: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading' });

    void (async () => {
      try {
        const lookup = await loadActivityById(services, activityId);

        if (lookup.status === 'unknown') {
          if (!cancelled) {
            setState({ status: 'unknown' });
          }
          return;
        }

        if (lookup.status === 'malformed') {
          if (!cancelled) {
            setState({ status: 'malformed' });
          }
          return;
        }

        const reviews = await loadRunReviews(services);
        const review = reviewForActivity(lookup.activity, reviews.rows);

        if (!cancelled) {
          setState({
            status: 'ready',
            activity: lookup.activity,
            review,
            skipped: lookup.skipped + reviews.skipped,
          });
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
  }, [services, activityId, reloadKey]);

  function reload(): void {
    setReloadKey((key) => key + 1);
  }

  if (state.status === 'loading') {
    return <LoadingLine />;
  }

  if (state.status === 'error') {
    return <ErrorLine onRetry={reload} />;
  }

  if (state.status === 'malformed') {
    return <ErrorLine onRetry={reload} text={TEXT.activity.malformedRecord} />;
  }

  if (state.status === 'unknown') {
    return (
      <p
        role="status"
        className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]"
      >
        {TEXT.activity.notFound}
      </p>
    );
  }

  const { activity, review, skipped } = state;

  return (
    <ActivityContent
      key={activity.id}
      activity={activity}
      review={review}
      skipped={skipped}
      services={services}
      onSaved={(updated) => {
        setState((previous) =>
          previous.status === 'ready' ? { ...previous, activity: updated } : previous,
        );
      }}
    />
  );
}

function ActivityContent({
  activity,
  review,
  skipped,
  services,
  onSaved,
}: {
  readonly activity: Activity;
  readonly review: RunReview | null;
  readonly skipped: number;
  readonly services: AppServices;
  readonly onSaved: (activity: Activity) => void;
}): ReactElement {
  const units = useDistanceUnits();
  const [note, setNote] = useState(activity.note ?? '');
  const [noteState, setNoteState] = useState<NoteState>('idle');
  const sortedLaps = [...activity.laps].sort((left, right) => left.index - right.index);
  const paceValues = sortedLaps.map((lap) => safePace(lap.distanceM, lap.durationS));
  const hrValues = sortedLaps.map((lap) => lap.avgHr);
  const firstPace = paceValues.find((value): value is number => value !== null) ?? null;
  const lastPace =
    [...paceValues].reverse().find((value): value is number => value !== null) ?? null;
  const firstHr = hrValues.find((value): value is number => value !== null) ?? null;
  const lastHr = [...hrValues].reverse().find((value): value is number => value !== null) ?? null;
  const fields = runReviewMarkerFields(review);

  async function saveNote(): Promise<void> {
    if (noteState === 'saving') {
      return;
    }

    setNoteState('saving');

    const cleaned = stripControlChars(note).slice(0, NOTE_MAX);
    const value = cleaned.trim() === '' ? null : cleaned;
    const candidate = { ...activity, note: value, updatedAt: services.now() };
    const parsed = activitySchema.safeParse(candidate);

    if (!parsed.success) {
      setNoteState('failed');
      return;
    }

    try {
      await services.adapter.write('activities', parsed.data);
      setNote(parsed.data.note ?? '');
      setNoteState('saved');
      onSaved(parsed.data);
    } catch {
      setNoteState('failed');
    }
  }

  return (
    <section className="flex flex-col gap-4">
      {skipped > 0 ? (
        <p role="status" className="text-sm text-[var(--warning)] text-[var(--warning)]">
          {TEXT.activity.malformed}
        </p>
      ) : null}

      <section className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] flex flex-col gap-2 p-3">
        <h2 className="text-lg font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
          {TEXT.activity.summaryHeading}
        </h2>
        <dl className="flex flex-col gap-1 text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
          <SummaryRow label={TEXT.activity.dateLabel} value={activity.localDate} />
          <SummaryRow
            label={TEXT.activity.distanceLabel}
            value={formatDistanceKm(activity.distanceM, units)}
          />
          <SummaryRow
            label={TEXT.activity.durationLabel}
            value={formatDuration(activity.movingTimeS)}
          />
          <SummaryRow
            label={TEXT.activity.avgHrLabel}
            value={
              activity.avgHr === null
                ? TEXT.activity.notRecorded
                : formatUiText(TEXT.activity.hrValue, { value: String(activity.avgHr) })
            }
          />
          <SummaryRow
            label={TEXT.activity.maxHrLabel}
            value={
              activity.maxHr === null
                ? TEXT.activity.notRecorded
                : formatUiText(TEXT.activity.hrValue, { value: String(activity.maxHr) })
            }
          />
          <SummaryRow
            label={TEXT.activity.cadenceLabel}
            value={
              activity.cadence === null
                ? TEXT.activity.notRecorded
                : formatUiText(TEXT.activity.cadenceValue, {
                    value: formatNumber(activity.cadence),
                  })
            }
          />
          <SummaryRow
            label={TEXT.activity.elevationLabel}
            value={
              activity.elevationGainM === null
                ? TEXT.activity.notRecorded
                : formatUiText(TEXT.activity.elevationValue, {
                    value: formatNumber(activity.elevationGainM),
                  })
            }
          />
          <SummaryRow label={TEXT.activity.sourceLabel} value={activity.source} />
        </dl>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
          {TEXT.activity.lapsHeading}
        </h2>
        {sortedLaps.length === 0 ? (
          <EmptyLine text={TEXT.activity.lapsEmpty} />
        ) : (
          <table className="w-full table-auto border-collapse text-left text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
            <caption className="pb-1 text-left text-sm font-medium text-[var(--foreground)] dark:text-[var(--foreground)]">
              {TEXT.activity.lapsCaption}
            </caption>
            <thead>
              <tr>
                <th scope="col">{TEXT.activity.lapIndex}</th>
                <th scope="col">{TEXT.activity.lapDistance}</th>
                <th scope="col">{TEXT.activity.lapDuration}</th>
                <th scope="col">{TEXT.activity.lapAvgHr}</th>
                <th scope="col">{TEXT.activity.lapPace}</th>
              </tr>
            </thead>
            <tbody>
              {sortedLaps.map((lap) => {
                const pace = safePace(lap.distanceM, lap.durationS);

                return (
                  <tr key={lap.index}>
                    <td>{String(lap.index)}</td>
                    <td>{formatDistanceKm(lap.distanceM, units)}</td>
                    <td>{formatDuration(lap.durationS)}</td>
                    <td>
                      {lap.avgHr === null
                        ? TEXT.activity.notRecorded
                        : formatUiText(TEXT.activity.hrValue, { value: String(lap.avgHr) })}
                    </td>
                    <td>{pace === null ? TEXT.activity.notRecorded : `${formatPace(pace)} /km`}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </section>

      <LapsChart
        title={TEXT.activity.paceChartTitle}
        ariaLabel={TEXT.activity.paceChartAria}
        legend={TEXT.activity.lapPace}
        emptyText={TEXT.activity.chartEmpty}
        summary={
          paceValues.length === 0 || firstPace === null || lastPace === null
            ? TEXT.activity.chartEmpty
            : formatUiText(TEXT.activity.paceChartSummary, {
                count: String(paceValues.length),
                first: formatPace(firstPace),
                last: formatPace(lastPace),
              })
        }
        values={paceValues}
        seriesId="pace"
      />
      <LapsChart
        title={TEXT.activity.hrChartTitle}
        ariaLabel={TEXT.activity.hrChartAria}
        legend={TEXT.activity.lapAvgHr}
        emptyText={TEXT.activity.chartEmpty}
        summary={
          hrValues.length === 0 || firstHr === null || lastHr === null
            ? TEXT.activity.chartEmpty
            : formatUiText(TEXT.activity.hrChartSummary, {
                count: String(hrValues.length),
                first: String(firstHr),
                last: String(lastHr),
              })
        }
        values={hrValues}
        seriesId="hr"
      />

      <section className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] flex flex-col gap-2 p-3">
        <h2 className="text-lg font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
          {TEXT.activity.reviewHeading}
        </h2>
        <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
          {activity.rpe === null
            ? TEXT.activity.rpeMissing
            : formatUiText(TEXT.activity.rpeLabel, { value: String(activity.rpe) })}
        </p>
        <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
          {formatUiText(TEXT.activity.painFlagLabel, {
            value: activity.painFlag ? TEXT.engine.yes : TEXT.engine.no,
          })}
        </p>
        <ReviewMarkers fields={fields} />
        {activity.plannedSessionId === null ? (
          <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
            {TEXT.activity.reviewNone}
          </p>
        ) : (
          <a
            href={`/reviews?review=${encodeURIComponent(activity.plannedSessionId)}`}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] min-h-11 w-fit px-3 text-sm font-medium"
          >
            {TEXT.activity.openReview}
          </a>
        )}
      </section>

      <section className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] flex flex-col gap-2 p-3">
        <h2 className="text-lg font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
          {TEXT.activity.noteHeading}
        </h2>
        <p className="whitespace-pre-wrap text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
          {activity.note === null || activity.note === '' ? TEXT.activity.noteEmpty : activity.note}
        </p>
        <label
          htmlFor="activity-note"
          className="text-base font-medium text-[var(--foreground)] dark:text-[var(--foreground)]"
        >
          {TEXT.activity.noteLabel}
        </label>
        <textarea
          id="activity-note"
          value={note}
          rows={3}
          maxLength={NOTE_MAX}
          aria-describedby="activity-note-hint"
          className="min-h-11 w-full rounded-md border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-base text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] aria-invalid:border-[var(--destructive)] min-h-11 w-full p-2 text-base"
          onChange={(event) => {
            setNote(stripControlChars(event.target.value).slice(0, NOTE_MAX));
            setNoteState('idle');
          }}
        />
        <p
          id="activity-note-hint"
          className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]"
        >
          {formatUiText(TEXT.activity.noteHint, { max: String(NOTE_MAX) })},{' '}
          {formatUiText(TEXT.activity.noteCounter, {
            count: String(note.length),
            max: String(NOTE_MAX),
          })}
        </p>
        <button
          type="button"
          disabled={noteState === 'saving'}
          className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-transparent bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] min-h-11 w-fit px-4 text-base font-semibold"
          onClick={() => {
            void saveNote();
          }}
        >
          {noteState === 'saving' ? TEXT.activity.noteSaving : TEXT.activity.noteSave}
        </button>
        {noteState === 'saved' ? (
          <p
            role="status"
            className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]"
          >
            {TEXT.activity.noteSaved}
          </p>
        ) : null}
        {noteState === 'failed' ? (
          <p role="alert" className="text-sm text-[var(--warning)] text-[var(--warning)]">
            {TEXT.activity.noteFailed}
          </p>
        ) : null}
      </section>
    </section>
  );
}

function SummaryRow({
  label,
  value,
}: {
  readonly label: string;
  readonly value: string;
}): ReactElement {
  return (
    <div className="flex flex-wrap justify-between gap-2">
      <dt className="font-medium">{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function safePace(distanceM: number, durationS: number): number | null {
  try {
    return paceSecPerKm(distanceM, durationS);
  } catch {
    return null;
  }
}

function LapsChart({
  title,
  ariaLabel,
  legend,
  summary,
  emptyText,
  values,
  seriesId,
}: {
  readonly title: string;
  readonly ariaLabel: string;
  readonly legend: string;
  readonly summary: string;
  readonly emptyText: string;
  readonly values: readonly (number | null)[];
  readonly seriesId: string;
}): ReactElement {
  const hasData = values.some((value) => typeof value === 'number');

  return (
    <div className="flex flex-col gap-1">
      <p className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
        {legend}
      </p>
      <ChartFrame
        title={title}
        ariaLabel={ariaLabel}
        summary={hasData ? summary : emptyText}
        viewBox={`0 0 ${DEFAULT_BOX.width} ${DEFAULT_BOX.height}`}
      >
        {hasData ? <BarSeries series={[{ id: seriesId, values, opacity: 0.8 }]} /> : null}
      </ChartFrame>
    </div>
  );
}
