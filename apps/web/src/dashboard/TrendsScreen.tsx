import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useState, type ReactElement, type ReactNode } from 'react';

import type { ReadinessStatus } from '@coach/coach-engine';
import { REVIEW_TRANSLATION_EN, type StrengthReview } from '@coach/shared';

import type { AppServices } from '../app/services';
import { Card } from '../components/ui/card';
import { ExerciseChart } from '../reviews/strength/ExerciseChart';
import { exerciseAttempts, exerciseSessions } from '../reviews/strength/ExerciseHistory';
import { exerciseName } from '../reviews/strength/templates';
import { ChartFrame } from '../ui/ChartFrame';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../components/ui/tabs';
import { ErrorLine, LoadingLine } from '../ui/states';
import { formatNumber, formatPace } from '../ui/formatters';
import { formatUiText, UI_TRANSLATION_EN } from '../ui/translation';
import { DEFAULT_BOX, Histogram, LineSeries, TimelineDots } from './charts';
import { ExpectedTimesCard } from './ExpectedTimesCard';
import { buildExpectedTimes } from './expectedTimes';
import { loadDashboardRecords } from './records';
import { buildTrendsModel, type ReadinessCheckpoint, type TrendsModel } from './trendsData';

/**
 * The Trends screen (REQ-F04-5, REQ-F04-6, REQ-F04-9): weekly volume vs plan, long-run progress,
 * easy-pace trend (derived easy range from the current VDOT), VDOT history and the readiness
 * card, then the five 7E displays: felt-strength/RPE chart, pain map with a per-area timeline,
 * challenge frequency for the last 6 weeks, per-exercise strength progress (reusing the Phase 7
 * `ExerciseChart`) and the readiness history.
 *
 * Every chart is drawn with `ChartFrame` (no chart library, no animation), has a title, an
 * accessible text summary, a visible legend and a shape/word encoding besides colour. A chart
 * with no data renders the same frame with a clear empty sentence saying what will appear there.
 */
const TEXT = UI_TRANSLATION_EN;

type TrendsState =
  | { readonly status: 'loading' }
  | { readonly status: 'error' }
  | { readonly status: 'ready'; readonly model: TrendsModel };

export type TrendsTab = 'training' | 'fitness' | 'recovery';

export interface TrendsScreenProps {
  readonly services: AppServices;
  readonly initialTab?: TrendsTab;
  readonly onTabChange?: (tab: TrendsTab) => void;
}

function isTrendsTab(value: string): value is TrendsTab {
  return value === 'training' || value === 'fitness' || value === 'recovery';
}

export function TrendsScreen({
  services,
  initialTab = 'training',
  onTabChange,
}: TrendsScreenProps): ReactElement {
  const [state, setState] = useState<TrendsState>({ status: 'loading' });
  const [reloadKey, setReloadKey] = useState(0);
  const [tab, setTab] = useState<TrendsTab>(initialTab);

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    let cancelled = false;
    setState({ status: 'loading' });

    void (async () => {
      try {
        const records = await loadDashboardRecords(services);
        const model = buildTrendsModel(services, records);

        if (!cancelled) {
          setState({ status: 'ready', model });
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
  }, [services, reloadKey]);

  if (state.status === 'loading') {
    return <LoadingLine />;
  }

  if (state.status === 'error') {
    return (
      <ErrorLine
        onRetry={() => {
          setReloadKey((key) => key + 1);
        }}
      />
    );
  }

  const { model } = state;
  const expectedTimes = buildExpectedTimes({
    profile: model.records.profile,
    goal: model.records.goal,
    plan: model.records.plan,
    activities: model.records.activities,
    runReviews: model.records.runReviews,
    strengthReviews: model.records.strengthReviews,
    today: model.today,
  });

  return (
    <div className="flex flex-col gap-4">
      {model.records.skipped > 0 ? (
        <p role="status" className="text-sm text-[var(--warning)]">
          {TEXT.trends.malformed}
        </p>
      ) : null}
      <Tabs
        value={tab}
        onValueChange={(value) => {
          if (!isTrendsTab(value)) {
            return;
          }
          setTab(value);
          onTabChange?.(value);
        }}
        className="flex flex-col gap-4"
      >
        <TabsList aria-label={TEXT.trends.tabsLabel}>
          <TabsTrigger value="training">{TEXT.trends.tabs.training}</TabsTrigger>
          <TabsTrigger value="fitness">{TEXT.trends.tabs.fitness}</TabsTrigger>
          <TabsTrigger value="recovery">{TEXT.trends.tabs.recovery}</TabsTrigger>
        </TabsList>
        <TabsContent value="training">
          <TabPanel>
            <VolumeSection model={model} />
            <LongRunSection model={model} />
          </TabPanel>
        </TabsContent>
        <TabsContent value="fitness">
          <TabPanel>
            <EasyPaceSection model={model} />
            <VdotSection model={model} />
            <ExpectedTimesCard
              estimate={expectedTimes.estimate}
              actualAvg={expectedTimes.actualAvg}
              outlook={expectedTimes.outlook}
            />
          </TabPanel>
        </TabsContent>
        <TabsContent value="recovery">
          <TabPanel>
            <ReadinessSection model={model} />
            <FeltRpeSection model={model} />
            <PainMapSection model={model} />
            <ChallengeSection model={model} />
            <ExerciseProgressSection model={model} />
            <ReadinessHistorySection model={model} />
          </TabPanel>
        </TabsContent>
      </Tabs>
    </div>
  );
}

const EASE_OUT: [number, number, number, number] = [0.23, 1, 0.32, 1];

function TabPanel({ children }: { readonly children: ReactNode }): ReactElement {
  const reduceMotion = useReducedMotion();

  return (
    <motion.div
      className="flex flex-col gap-4"
      initial={reduceMotion === true ? { opacity: 0 } : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: EASE_OUT }}
    >
      {children}
    </motion.div>
  );
}

function SectionHeading({ children }: { readonly children: string }): ReactElement {
  return <h2 className="text-lg font-semibold text-[var(--foreground)]">{children}</h2>;
}

function Legend({ labels }: { readonly labels: readonly string[] }): ReactElement {
  return (
    <ul className="flex flex-wrap gap-3 text-sm text-[var(--muted-foreground)]">
      {labels.map((label) => (
        <li key={label}>{label}</li>
      ))}
    </ul>
  );
}

function VolumeSection({ model }: { readonly model: TrendsModel }): ReactElement {
  const weeks = model.volumes;
  const planned = weeks.map((week) => week.plannedKm);
  const actual = weeks.map((week) => round1(week.actualKm));
  const latest = weeks.length === 0 ? null : (weeks[weeks.length - 1] ?? null);
  const summary =
    latest === null
      ? TEXT.trends.volumeEmpty
      : formatUiText(TEXT.trends.volumeSummary, {
          weeks: String(weeks.length),
          planned: formatNumber(planned.reduce((sum, value) => sum + value, 0)),
          actual: formatNumber(actual.reduce((sum, value) => sum + (value ?? 0), 0)),
          week: String(latest.weekNo),
          plannedKm: formatNumber(latest.plannedKm),
          actualKm: formatNumber(latest.actualKm),
        });

  const maxValue = Math.max(1, ...planned, ...actual);
  const plannedPoints = weeks.flatMap((week, index) => {
    const value = planned[index] ?? 0;
    return value > 0 ? [{ date: week.startDate, value }] : [];
  });
  const actualPoints = weeks.flatMap((week, index) => {
    const value = actual[index] ?? 0;
    return value > 0 ? [{ date: week.startDate, value }] : [];
  });

  return (
    <section className="flex flex-col gap-2">
      <SectionHeading>{TEXT.trends.volumeTitle}</SectionHeading>
      <Legend labels={[TEXT.trends.volumePlannedSeries, TEXT.trends.volumeActualSeries]} />
      <ChartFrame
        title={TEXT.trends.volumeTitle}
        ariaLabel={TEXT.trends.volumeAria}
        summary={summary}
        viewBox={`0 0 ${DEFAULT_BOX.width} ${DEFAULT_BOX.height}`}
      >
        {weeks.length === 0 ? null : (
          <LineSeries
            domain={{ min: 0, max: maxValue }}
            series={[
              { id: 'planned', points: plannedPoints, marker: 'circle' },
              { id: 'actual', points: actualPoints, marker: 'square', dash: '5 3' },
            ]}
          />
        )}
      </ChartFrame>
    </section>
  );
}

function LongRunSection({ model }: { readonly model: TrendsModel }): ReactElement {
  const weeks = model.volumes;
  const latest = weeks.length === 0 ? null : (weeks[weeks.length - 1] ?? null);
  const planned = weeks.map((week) => round1(week.plannedLongM / 1000));
  const actual = weeks.map((week) =>
    week.actualLongM === null ? null : round1(week.actualLongM / 1000),
  );
  const summary =
    latest === null
      ? TEXT.trends.longRunEmpty
      : formatUiText(TEXT.trends.longRunSummary, {
          weeks: String(weeks.length),
          week: String(latest.weekNo),
          actual:
            latest.actualLongM === null
              ? TEXT.engine.none
              : formatNumber(latest.actualLongM / 1000),
          planned: formatNumber(latest.plannedLongM / 1000),
        });

  const maxValue = Math.max(
    1,
    ...planned,
    ...actual.filter((value): value is number => value !== null),
  );
  const plannedPoints = weeks.flatMap((week, index) => {
    const value = planned[index] ?? 0;
    return value > 0 ? [{ date: week.startDate, value }] : [];
  });
  const actualPoints = weeks.flatMap((week, index) => {
    const value = actual[index];
    return value !== null && value !== undefined && value > 0
      ? [{ date: week.startDate, value }]
      : [];
  });

  return (
    <section className="flex flex-col gap-2">
      <SectionHeading>{TEXT.trends.longRunTitle}</SectionHeading>
      <Legend labels={[TEXT.trends.longRunPlannedSeries, TEXT.trends.longRunActualSeries]} />
      <ChartFrame
        title={TEXT.trends.longRunTitle}
        ariaLabel={TEXT.trends.longRunAria}
        summary={summary}
        viewBox={`0 0 ${DEFAULT_BOX.width} ${DEFAULT_BOX.height}`}
      >
        {weeks.length === 0 ? null : (
          <LineSeries
            domain={{ min: 0, max: maxValue }}
            series={[
              { id: 'plannedLong', points: plannedPoints, marker: 'circle' },
              { id: 'actualLong', points: actualPoints, marker: 'square', dash: '5 3' },
            ]}
          />
        )}
      </ChartFrame>
    </section>
  );
}

function EasyPaceSection({ model }: { readonly model: TrendsModel }): ReactElement {
  const points = model.easyPoints;
  const paces = model.easyPaces;
  const hasData = points.length > 0 && paces !== null;
  const summary = hasData
    ? formatUiText(TEXT.trends.easyPaceSummary, {
        count: String(points.length),
        first: points[0]?.date ?? '',
        last: points[points.length - 1]?.date ?? '',
        firstPace: formatPace(points[0]?.paceSecPerKm ?? 0),
        lastPace: formatPace(points[points.length - 1]?.paceSecPerKm ?? 0),
      })
    : TEXT.trends.easyPaceEmpty;

  return (
    <section className="flex flex-col gap-2">
      <SectionHeading>{TEXT.trends.easyPaceTitle}</SectionHeading>
      {paces === null ? null : (
        <p className="text-sm text-[var(--muted-foreground)]">
          {formatUiText(TEXT.trends.easyRangeNote, {
            fast: formatPace(paces.easyFast),
            slow: formatPace(paces.easySlow),
          })}
        </p>
      )}
      <Legend labels={[TEXT.trends.easyPaceSeries]} />
      <ChartFrame
        title={TEXT.trends.easyPaceTitle}
        ariaLabel={TEXT.trends.easyPaceAria}
        summary={summary}
        viewBox={`0 0 ${DEFAULT_BOX.width} ${DEFAULT_BOX.height}`}
      >
        {hasData ? (
          <LineSeries
            series={[
              {
                id: 'easyPace',
                points: points.map((point) => ({ date: point.date, value: point.paceSecPerKm })),
                marker: 'circle',
              },
            ]}
          />
        ) : null}
      </ChartFrame>
    </section>
  );
}

function VdotSection({ model }: { readonly model: TrendsModel }): ReactElement {
  const points = model.vdotPoints;
  const baseline = model.vdotBaseline;
  const hasData = points.length > 0;
  const summary = hasData
    ? formatUiText(TEXT.trends.vdotSummary, {
        count: String(points.length),
        latest: formatNumber(points[points.length - 1]?.vdot ?? Number.NaN),
        baseline: baseline === null ? TEXT.engine.none : formatNumber(baseline.vdot),
        confidence:
          baseline === null
            ? TEXT.engine.none
            : baseline.confidence === 'measured'
              ? TEXT.trends.confidenceMeasured
              : TEXT.trends.confidenceStale,
      })
    : TEXT.trends.vdotEmpty;

  return (
    <section className="flex flex-col gap-2">
      <SectionHeading>{TEXT.trends.vdotTitle}</SectionHeading>
      <Legend labels={[TEXT.trends.vdotSeries]} />
      <ChartFrame
        title={TEXT.trends.vdotTitle}
        ariaLabel={TEXT.trends.vdotAria}
        summary={summary}
        viewBox={`0 0 ${DEFAULT_BOX.width} ${DEFAULT_BOX.height}`}
      >
        {hasData ? (
          <LineSeries
            series={[
              {
                id: 'vdot',
                points: points.map((point) => ({ date: point.date, value: point.vdot })),
                marker: 'circle',
              },
            ]}
          />
        ) : null}
      </ChartFrame>
    </section>
  );
}

const READINESS_ICON: Readonly<Record<ReadinessStatus, string>> = {
  green: '✓',
  amber: '!',
  red: '✕',
};

const READINESS_TONE: Readonly<Record<ReadinessStatus, string>> = {
  green: 'text-[var(--success)]',
  amber: 'text-[var(--warning)]',
  red: 'text-[var(--danger)]',
};

function readinessWord(status: ReadinessStatus): string {
  return TEXT.trends.readinessStatuses[status];
}

function ReadinessSection({ model }: { readonly model: TrendsModel }): ReactElement {
  const current = model.readiness.current;

  return (
    <section className="flex flex-col gap-2">
      <SectionHeading>{TEXT.trends.readinessHeading}</SectionHeading>
      {current === null ? (
        <p className="text-base text-[var(--muted-foreground)]">{TEXT.trends.readinessEmpty}</p>
      ) : (
        <Card asChild>
          <section
            data-status={current.status}
            className={`flex flex-col gap-2 p-4 ${READINESS_TONE[current.status]}`}
          >
            <p className="text-base font-semibold">
              <span aria-hidden="true">{`${READINESS_ICON[current.status]} `}</span>
              {formatUiText(TEXT.trends.statusLine, { status: readinessWord(current.status) })}
            </p>
            <h3 className="text-base font-semibold text-[var(--foreground)]">
              {TEXT.trends.readinessReasonsHeading}
            </h3>
            {current.reasons.length === 0 ? (
              <p className="text-sm text-[var(--muted-foreground)]">
                {TEXT.trends.readinessNoReasons}
              </p>
            ) : (
              <ul className="flex flex-col gap-1 text-sm text-[var(--muted-foreground)]">
                {current.reasons.map((reason) => (
                  <li key={`${reason.code}-${reason.message}`}>{reason.message}</li>
                ))}
              </ul>
            )}
          </section>
        </Card>
      )}
    </section>
  );
}

function FeltRpeSection({ model }: { readonly model: TrendsModel }): ReactElement {
  const feltRpe = model.feltRpe;
  const total = feltRpe.runFelt.length + feltRpe.runRpe.length + feltRpe.strengthFelt.length;
  const hasData = total > 0;
  const baseSummary = hasData
    ? formatUiText(TEXT.trends.feltRpeSummary, {
        runCount: String(feltRpe.runReviewCount),
        strengthCount: String(feltRpe.strengthReviewCount),
        latestFelt: feltRpe.latestFelt === null ? TEXT.engine.none : String(feltRpe.latestFelt),
        latestRpe: feltRpe.latestRpe === null ? TEXT.engine.none : String(feltRpe.latestRpe),
      })
    : TEXT.trends.feltRpeEmpty;

  return (
    <section className="flex flex-col gap-2">
      <SectionHeading>{TEXT.trends.feltRpeTitle}</SectionHeading>
      <Legend
        labels={[
          TEXT.trends.feltRpeRunSeries,
          TEXT.trends.feltRpeRpeSeries,
          TEXT.trends.feltRpeStrengthSeries,
        ]}
      />
      <ChartFrame
        title={TEXT.trends.feltRpeTitle}
        ariaLabel={TEXT.trends.feltRpeAria}
        summary={baseSummary}
        viewBox={`0 0 ${DEFAULT_BOX.width} ${DEFAULT_BOX.height}`}
      >
        {hasData ? (
          <LineSeries
            domain={{ min: 0, max: 10 }}
            series={[
              { id: 'runFelt', points: feltRpe.runFelt, marker: 'circle' },
              { id: 'runRpe', points: feltRpe.runRpe, marker: 'square', dash: '4 3' },
              { id: 'strengthFelt', points: feltRpe.strengthFelt, marker: 'triangle', dash: '2 2' },
            ]}
          />
        ) : null}
      </ChartFrame>
    </section>
  );
}

function areaText(area: string): string {
  return (REVIEW_TRANSLATION_EN.bodyAreas as Record<string, string | undefined>)[area] ?? area;
}

function sideText(side: string): string {
  return (REVIEW_TRANSLATION_EN.painSides as Record<string, string | undefined>)[side] ?? side;
}

function painLevelText(level: string): string {
  return (REVIEW_TRANSLATION_EN.painLabels as Record<string, string | undefined>)[level] ?? level;
}

function PainMapSection({ model }: { readonly model: TrendsModel }): ReactElement {
  const groups = model.painGroups;
  const timelines = model.painTimelines;

  return (
    <section className="flex flex-col gap-2">
      <SectionHeading>{TEXT.trends.painMapTitle}</SectionHeading>
      {groups.length === 0 ? (
        <p className="text-base text-[var(--muted-foreground)]">{TEXT.trends.painMapEmpty}</p>
      ) : (
        <>
          <div className="flex flex-col gap-2">
            {groups.map((group) => (
              <Card asChild key={group.key}>
                <section
                  data-area={group.area}
                  data-side={group.side}
                  className="flex flex-col gap-2 p-4"
                >
                  <h3 className="text-base font-semibold text-[var(--foreground)]">
                    {formatUiText(TEXT.trends.painGroupHeading, {
                      area: areaText(group.area),
                      side: sideText(group.side),
                    })}
                  </h3>
                  <ul className="flex flex-col gap-1 text-sm text-[var(--muted-foreground)]">
                    {group.entries.map((entry) => (
                      <li
                        key={`${entry.reviewKind}-${entry.reviewId}-${entry.date}-${String(entry.index)}`}
                      >
                        {formatUiText(TEXT.trends.painEntryLine, {
                          date: entry.date,
                          severity: String(entry.severity),
                          level: painLevelText(entry.derivedLevel),
                        })}
                      </li>
                    ))}
                  </ul>
                </section>
              </Card>
            ))}
          </div>

          {timelines.map((timeline) => {
            const severities = timeline.points.map((point) => point.value);
            const summary = formatUiText(TEXT.trends.painTimelineSummary, {
              area: areaText(timeline.area),
              count: String(timeline.points.length),
              min: String(Math.min(...severities)),
              max: String(Math.max(...severities)),
            });
            const title = formatUiText(TEXT.trends.painTimelineHeading, {
              area: areaText(timeline.area),
            });

            return (
              <section key={timeline.area} className="flex flex-col gap-1">
                <h3 className="text-base font-semibold text-[var(--foreground)]">{title}</h3>
                <ChartFrame
                  title={title}
                  ariaLabel={TEXT.trends.painMapTitle}
                  summary={summary}
                  viewBox={`0 0 ${DEFAULT_BOX.width} ${DEFAULT_BOX.height}`}
                >
                  <TimelineDots entries={timeline.points} />
                </ChartFrame>
              </section>
            );
          })}
        </>
      )}
    </section>
  );
}

function ChallengeSection({ model }: { readonly model: TrendsModel }): ReactElement {
  const { entries, reviewCount } = model.challenges;
  const total = entries.reduce((sum, entry) => sum + entry.count, 0);
  const hasData = entries.length > 0;

  return (
    <section className="flex flex-col gap-2">
      <SectionHeading>{TEXT.trends.challengeTitle}</SectionHeading>
      {hasData ? (
        <ul className="flex flex-col gap-1 text-sm text-[var(--muted-foreground)]">
          {entries.map((entry) => (
            <li key={`${entry.kind}:${entry.id}`}>
              {formatUiText(TEXT.trends.challengeLine, {
                label: entry.label,
                count: String(entry.count),
              })}
            </li>
          ))}
        </ul>
      ) : null}
      <ChartFrame
        title={TEXT.trends.challengeTitle}
        ariaLabel={TEXT.trends.challengeTitle}
        summary={
          hasData
            ? formatUiText(TEXT.trends.challengeSummary, {
                total: String(total),
                reviews: String(reviewCount),
              })
            : TEXT.trends.challengeEmpty
        }
        viewBox={`0 0 ${DEFAULT_BOX.width} ${DEFAULT_BOX.height}`}
      >
        {hasData ? (
          <Histogram
            entries={entries.map((entry) => ({
              id: `${entry.kind}:${entry.id}`,
              count: entry.count,
            }))}
          />
        ) : null}
      </ChartFrame>
    </section>
  );
}

function ExerciseProgressSection({ model }: { readonly model: TrendsModel }): ReactElement {
  const live = model.records.strengthReviews.filter((review) => review.deletedAt === null);
  const exerciseIds = collectExerciseIds(live);

  return (
    <section className="flex flex-col gap-2">
      <SectionHeading>{TEXT.trends.exerciseHeading}</SectionHeading>
      {exerciseIds.length === 0 ? (
        <p className="text-base text-[var(--muted-foreground)]">{TEXT.trends.exerciseEmpty}</p>
      ) : (
        exerciseIds.map((exerciseId) => {
          const attempts = exerciseAttempts(live, exerciseId);
          const latestRir = attempts.find((attempt) => attempt.repsInReserve !== undefined);

          return (
            <section key={exerciseId} className="flex flex-col gap-1">
              <h3 className="text-base font-semibold text-[var(--foreground)]">
                {formatUiText(TEXT.trends.exerciseHeadingName, {
                  name: exerciseName(exerciseId),
                })}
              </h3>
              <ExerciseChart
                sessions={exerciseSessions(live, exerciseId)}
                exerciseId={exerciseId}
              />
              <p className="text-sm text-[var(--muted-foreground)]">
                {latestRir === undefined
                  ? TEXT.trends.exerciseRepsInReserveNone
                  : formatUiText(TEXT.trends.exerciseRepsInReserve, {
                      values: String(latestRir.repsInReserve),
                    })}
              </p>
            </section>
          );
        })
      )}
    </section>
  );
}

function collectExerciseIds(reviews: readonly StrengthReview[]): readonly string[] {
  const ids = new Set<string>();

  for (const review of reviews) {
    for (const exercise of review.exercises) {
      if (exercise.skipped === true) {
        continue;
      }
      if (exercise.sets.length === 0) {
        continue;
      }
      ids.add(exercise.exerciseId);
    }
  }

  return [...ids].sort();
}

function ReadinessHistorySection({ model }: { readonly model: TrendsModel }): ReactElement {
  const { history, counts, reasonWords } = model.readiness;
  const hasData = history.length > 0;
  const summary = hasData
    ? formatUiText(TEXT.trends.readinessHistorySummary, {
        weeks: String(history.length),
        green: String(counts.green),
        amber: String(counts.amber),
        red: String(counts.red),
      })
    : TEXT.trends.readinessHistoryEmpty;
  const recent = history.slice(-12);

  return (
    <section className="flex flex-col gap-2">
      <SectionHeading>{TEXT.trends.readinessHistoryTitle}</SectionHeading>
      <ChartFrame
        title={TEXT.trends.readinessHistoryTitle}
        ariaLabel={TEXT.trends.readinessHistoryAria}
        summary={summary}
        viewBox={`0 0 ${DEFAULT_BOX.width} ${DEFAULT_BOX.height}`}
      >
        {hasData ? (
          <TimelineDots
            entries={history.map((checkpoint) => ({
              date: checkpoint.date,
              value: statusRank(checkpoint.status),
              status: checkpoint.status,
            }))}
          />
        ) : null}
      </ChartFrame>
      {hasData ? (
        <>
          <ul className="flex flex-wrap gap-3 text-sm text-[var(--muted-foreground)]">
            {(['green', 'amber', 'red'] as const).map((status) => (
              <li key={status}>
                {formatUiText(TEXT.trends.readinessCount, {
                  status: readinessWord(status),
                  count: String(counts[status]),
                })}
              </li>
            ))}
          </ul>
          <p className="text-sm text-[var(--muted-foreground)]">
            {reasonWords.length === 0
              ? TEXT.trends.readinessNoReasons
              : formatUiText(TEXT.trends.readinessHistoryReasons, {
                  reasons: reasonWords.join('; '),
                })}
          </p>
          <ul className="flex flex-col gap-1 text-sm text-[var(--muted-foreground)]">
            {recent.map((checkpoint: ReadinessCheckpoint) => (
              <li key={checkpoint.date}>
                {formatUiText(TEXT.trends.readinessCheckpointLine, {
                  date: checkpoint.date,
                  status: readinessWord(checkpoint.status),
                })}
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}

function statusRank(status: ReadinessStatus): number {
  return status === 'green' ? 0 : status === 'amber' ? 1 : 2;
}

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}
