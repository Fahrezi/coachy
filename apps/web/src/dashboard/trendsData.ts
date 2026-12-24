import { computeReadiness, type ReadinessResult, type ReadinessStatus } from '@coach/coach-engine';
import {
  selectBaselineVdot,
  trainingPaces,
  vdotFromResult,
  type BaselineVdot,
  type TrainingPaces,
} from '@coach/fitness';
import {
  BODY_AREAS,
  PAIN_SIDES,
  REVIEW_CONFIG,
  REVIEW_TRANSLATION_EN,
  derivePainLevel,
  mondayOfWeek,
  paceSecPerKm,
  toLocalDate,
  type Activity,
  type FitnessProfile,
  type PainLabel,
  type Plan,
  type RunReview,
  type StrengthReview,
} from '@coach/shared';

import type { AppServices } from '../app/services';
import { buildEvaluateContext, daysBetweenLocalDates, type LoadedRecords } from '../advice/context';
import { addDaysLocalDate } from '../onboarding/dates';
import type { DashboardRecords } from './records';

/**
 * The pure Trends derivations (REQ-F04-5, REQ-F04-6).
 *
 * Every value comes from the shared schemas and the packages — `selectBaselineVdot`,
 * `trainingPaces`, `vdotFromResult`, `computeReadiness`, `derivePainLevel`, `paceSecPerKm` —
 * never a second rule. No clock is read: `today` is passed in (or taken once from
 * `AppServices.now()` in the model builder), and the inputs are never mutated.
 */
export const CHALLENGE_WINDOW_DAYS = REVIEW_CONFIG.challenge.window * 7;
export const EASY_HISTORY_CHECKPOINTS = 26;

export interface WeekVolume {
  readonly weekNo: number;
  readonly startDate: string;
  readonly plannedKm: number;
  readonly actualKm: number;
  readonly plannedLongM: number;
  readonly actualLongM: number | null;
}

/** One row per plan week: planned km vs actual km, planned longest session vs actual longest run. */
export function weeklyVolumes(
  plan: Plan | null,
  activities: readonly Activity[],
): readonly WeekVolume[] {
  if (plan === null) {
    return [];
  }

  return plan.weeks.map((week) => {
    const endDate = addDaysLocalDate(week.startDate, 6);
    const inWeek = activities.filter(
      (activity) => activity.localDate >= week.startDate && activity.localDate <= endDate,
    );
    const actualKm = inWeek.reduce((sum, activity) => sum + activity.distanceM, 0) / 1000;
    const longSessions = week.sessions.filter((session) => session.slot === 'long');
    const plannedCandidates = longSessions.length > 0 ? longSessions : week.sessions;
    const plannedLongM = plannedCandidates.reduce(
      (max, session) => Math.max(max, session.plannedDistanceM),
      0,
    );
    const actualLongM =
      inWeek.length === 0 ? null : Math.max(...inWeek.map((activity) => activity.distanceM));

    return {
      weekNo: week.weekNo,
      startDate: week.startDate,
      plannedKm: week.plannedKm,
      actualKm,
      plannedLongM,
      actualLongM,
    };
  });
}

export interface EasyPacePoint {
  readonly date: string;
  readonly paceSecPerKm: number;
}

/** Activities whose average pace falls inside the derived easy range, ascending by date. */
export function easyPacePoints(
  activities: readonly Activity[],
  paces: TrainingPaces | null,
): readonly EasyPacePoint[] {
  if (paces === null) {
    return [];
  }

  const points: EasyPacePoint[] = [];

  for (const activity of activities) {
    try {
      const pace = paceSecPerKm(activity.distanceM, activity.movingTimeS);

      if (pace >= paces.easyFast && pace <= paces.easySlow) {
        points.push({ date: activity.localDate, paceSecPerKm: pace });
      }
    } catch {
      // A record that cannot produce a pace is skipped, never invented.
    }
  }

  return points.sort((left, right) =>
    left.date === right.date ? 0 : left.date < right.date ? -1 : 1,
  );
}

export interface VdotPoint {
  readonly date: string;
  readonly vdot: number;
}

/** VDOT from every valid stored race result (highest per date), ascending by date. */
export function vdotHistory(profile: FitnessProfile | null): readonly VdotPoint[] {
  if (profile === null) {
    return [];
  }

  const byDate = new Map<string, number>();

  for (const result of profile.results) {
    try {
      const vdot = vdotFromResult(result.distance_m, result.time_s);
      const existing = byDate.get(result.date);

      if (existing === undefined || vdot > existing) {
        byDate.set(result.date, vdot);
      }
    } catch {
      // An invalid stored result is skipped; the rest of the history still renders.
    }
  }

  return [...byDate.entries()]
    .sort((left, right) => (left[0] === right[0] ? 0 : left[0] < right[0] ? -1 : 1))
    .map(([date, vdot]) => ({ date, vdot }));
}

export interface ChallengeCount {
  readonly kind: 'run' | 'strength';
  readonly id: string;
  readonly label: string;
  readonly count: number;
}

export interface ChallengeFrequency {
  readonly entries: readonly ChallengeCount[];
  readonly reviewCount: number;
}

/** Challenge counts over the trailing 6 weeks (42 days) ending at `today`. */
export function challengeFrequency(
  runReviews: readonly RunReview[],
  strengthReviews: readonly StrengthReview[],
  today: string,
): ChallengeFrequency {
  const counts = new Map<string, ChallengeCount>();
  let reviewCount = 0;

  function bump(kind: 'run' | 'strength', rawId: string): void {
    const id = kind === 'run' ? rawId : rawId;
    const key = `${kind}:${id}`;
    const existing = counts.get(key);
    const label =
      kind === 'run'
        ? ((REVIEW_TRANSLATION_EN.challenges as Record<string, { label: string } | undefined>)[
            rawId
          ]?.label ?? rawId)
        : ((REVIEW_TRANSLATION_EN.strengthChallenges as Record<string, string | undefined>)[
            rawId
          ] ?? rawId);

    if (existing === undefined) {
      counts.set(key, { kind, id, label, count: 1 });
    } else {
      counts.set(key, { ...existing, count: existing.count + 1 });
    }
  }

  for (const review of runReviews) {
    if (review.deletedAt !== null || !inWindow(review.sessionDate, today)) {
      continue;
    }

    if (review.challenges.length === 0) {
      continue;
    }

    reviewCount += 1;
    for (const id of review.challenges) {
      bump('run', id);
    }
  }

  for (const review of strengthReviews) {
    if (review.deletedAt !== null || !inWindow(review.date, today)) {
      continue;
    }

    if (review.challenges.length === 0) {
      continue;
    }

    reviewCount += 1;
    for (const id of review.challenges) {
      bump('strength', id);
    }
  }

  const entries = [...counts.values()].sort((left, right) => {
    if (left.count !== right.count) {
      return right.count - left.count;
    }

    if (left.kind !== right.kind) {
      return left.kind < right.kind ? -1 : 1;
    }

    return left.id < right.id ? -1 : left.id > right.id ? 1 : 0;
  });

  return { entries, reviewCount };
}

function inWindow(localDate: string, today: string): boolean {
  const difference = daysBetweenLocalDates(localDate, today);

  return difference !== null && difference >= 0 && difference <= CHALLENGE_WINDOW_DAYS;
}

export interface PainEntryRow {
  readonly date: string;
  readonly area: string;
  readonly side: string;
  readonly severity: number;
  readonly derivedLevel: PainLabel;
  readonly reviewKind: 'run' | 'strength';
  readonly reviewId: string;
  readonly index: number;
}

/** Every pain entry of every live review with its derived pain level, newest first. */
export function painEntryRows(
  runReviews: readonly RunReview[],
  strengthReviews: readonly StrengthReview[],
): readonly PainEntryRow[] {
  const rows: PainEntryRow[] = [];

  function add(
    kind: 'run' | 'strength',
    reviewId: string,
    date: string,
    entries: readonly {
      readonly area: string;
      readonly side: string;
      readonly severity: number;
      readonly character?: string;
      readonly effect: string;
    }[],
  ): void {
    entries.forEach((entry, index) => {
      rows.push({
        date,
        area: entry.area,
        side: entry.side,
        severity: entry.severity,
        derivedLevel: derivePainLevel([
          {
            severity: entry.severity,
            ...(entry.character === undefined ? {} : { character: entry.character }),
            effect: entry.effect,
          },
        ]),
        reviewKind: kind,
        reviewId,
        index,
      });
    });
  }

  for (const review of runReviews) {
    if (review.deletedAt !== null) {
      continue;
    }
    add('run', review.id, review.sessionDate, review.pain);
  }

  for (const review of strengthReviews) {
    if (review.deletedAt !== null) {
      continue;
    }
    add('strength', review.id, review.date, review.pain);
  }

  return rows.sort((left, right) => {
    if (left.date !== right.date) {
      return left.date < right.date ? 1 : -1;
    }
    if (left.reviewKind !== right.reviewKind) {
      return left.reviewKind < right.reviewKind ? -1 : 1;
    }
    if (left.reviewId !== right.reviewId) {
      return left.reviewId < right.reviewId ? -1 : 1;
    }
    return left.index - right.index;
  });
}

export interface PainGroup {
  readonly key: string;
  readonly area: string;
  readonly side: string;
  readonly entries: readonly PainEntryRow[];
}

export interface PainTimeline {
  readonly area: string;
  readonly points: readonly { readonly date: string; readonly value: number }[];
}

function areaRank(area: string): number {
  const index = (BODY_AREAS as readonly string[]).indexOf(area);

  return index < 0 ? BODY_AREAS.length : index;
}

function sideRank(side: string): number {
  const index = (PAIN_SIDES as readonly string[]).indexOf(side);

  return index < 0 ? PAIN_SIDES.length : index;
}

/** Pain entries grouped by area and side, in the review enum order. */
export function groupPainEntries(rows: readonly PainEntryRow[]): readonly PainGroup[] {
  const groups = new Map<string, PainEntryRow[]>();

  for (const row of rows) {
    const key = `${row.area}|${row.side}`;
    const bucket = groups.get(key);

    if (bucket === undefined) {
      groups.set(key, [row]);
    } else {
      bucket.push(row);
    }
  }

  return [...groups.entries()]
    .map(([key, entries]) => ({
      key,
      area: entries[0]?.area ?? '',
      side: entries[0]?.side ?? '',
      entries,
    }))
    .sort((left, right) => {
      const byArea = areaRank(left.area) - areaRank(right.area);

      return byArea !== 0 ? byArea : sideRank(left.side) - sideRank(right.side);
    });
}

/** One timeline per area (all sides together), ascending by date. */
export function painTimelines(rows: readonly PainEntryRow[]): readonly PainTimeline[] {
  const byArea = new Map<string, PainEntryRow[]>();

  for (const row of rows) {
    const bucket = byArea.get(row.area);

    if (bucket === undefined) {
      byArea.set(row.area, [row]);
    } else {
      bucket.push(row);
    }
  }

  return [...byArea.entries()]
    .map(([area, entries]) => ({
      area,
      points: entries
        .slice()
        .sort((left, right) => (left.date === right.date ? 0 : left.date < right.date ? -1 : 1))
        .map((entry) => ({ date: entry.date, value: entry.severity })),
    }))
    .sort((left, right) => areaRank(left.area) - areaRank(right.area));
}

export interface FeltRpePoint {
  readonly date: string;
  readonly value: number;
}

export interface FeltRpeModel {
  readonly runFelt: readonly FeltRpePoint[];
  readonly runRpe: readonly FeltRpePoint[];
  readonly strengthFelt: readonly FeltRpePoint[];
  readonly runReviewCount: number;
  readonly strengthReviewCount: number;
  readonly latestFelt: number | null;
  readonly latestRpe: number | null;
}

/** Felt strength and RPE over time: run reviews and strength reviews as separate series. */
export function feltRpeModel(
  runReviews: readonly RunReview[],
  strengthReviews: readonly StrengthReview[],
): FeltRpeModel {
  const liveRun = runReviews
    .filter((review) => review.deletedAt === null)
    .slice()
    .sort((left, right) =>
      left.sessionDate === right.sessionDate ? 0 : left.sessionDate < right.sessionDate ? -1 : 1,
    );
  const liveStrength = strengthReviews
    .filter((review) => review.deletedAt === null)
    .slice()
    .sort((left, right) => (left.date === right.date ? 0 : left.date < right.date ? -1 : 1));

  const runFelt: FeltRpePoint[] = [];
  const runRpe: FeltRpePoint[] = [];
  const strengthFelt: FeltRpePoint[] = [];

  for (const review of liveRun) {
    if (review.feltStrength !== null) {
      runFelt.push({ date: review.sessionDate, value: review.feltStrength });
    }
    if (review.rpe !== null) {
      runRpe.push({ date: review.sessionDate, value: review.rpe });
    }
  }

  for (const review of liveStrength) {
    strengthFelt.push({ date: review.date, value: review.strengthFeel });
  }

  const last = <T>(items: readonly T[]): T | null =>
    items.length === 0 ? null : (items[items.length - 1] ?? null);

  return {
    runFelt,
    runRpe,
    strengthFelt,
    runReviewCount: liveRun.length,
    strengthReviewCount: liveStrength.length,
    latestFelt: last(runFelt)?.value ?? null,
    latestRpe: last(runRpe)?.value ?? null,
  };
}

export interface ReadinessCheckpoint {
  readonly date: string;
  readonly status: ReadinessStatus;
}

export interface ReadinessHistoryModel {
  readonly current: ReadinessResult | null;
  readonly history: readonly ReadinessCheckpoint[];
  readonly counts: Readonly<Record<ReadinessStatus, number>>;
  readonly reasonWords: readonly string[];
}

function todayOf(services: AppServices): string | null {
  try {
    return toLocalDate(services.now(), services.timeZone);
  } catch {
    return null;
  }
}

/**
 * Current readiness plus a trailing weekly history of the last 26 weeks (or the available span,
 * when shorter): one `computeReadiness` call per weekly checkpoint on the same context builder
 * Home, Advice and Trends share (DR-110 C).
 */
export function readinessHistory(
  services: AppServices,
  records: DashboardRecords,
): ReadinessHistoryModel {
  const empty: ReadinessHistoryModel = {
    current: null,
    history: [],
    counts: { green: 0, amber: 0, red: 0 },
    reasonWords: [],
  };

  if (records.profile === null || records.goal === null || records.plan === null) {
    return empty;
  }

  const loaded: LoadedRecords = {
    profile: records.profile,
    goal: records.goal,
    plan: records.plan,
    activities: records.activities,
    strength: {
      sessions: records.strengthSessions,
      reviews: records.strengthReviews,
      followUps: records.followUps,
    },
    runReviews: records.runReviews,
    advice: [],
    adjustments: [],
  };

  let base;
  try {
    base = buildEvaluateContext(services, loaded);
  } catch {
    return empty;
  }

  let current: ReadinessResult;
  try {
    current = computeReadiness(base);
  } catch {
    return empty;
  }

  const today = todayOf(services);
  if (today === null) {
    return { ...empty, current };
  }

  const dates: string[] = [
    ...records.activities.map((activity) => activity.localDate),
    ...records.runReviews
      .filter((review) => review.deletedAt === null)
      .map((review) => review.sessionDate),
    ...records.strengthReviews
      .filter((review) => review.deletedAt === null)
      .map((review) => review.date),
    ...records.plan.weeks.map((week) => week.startDate),
  ];
  const earliest = dates.reduce<string | null>(
    (min, date) => (min === null || date < min ? date : min),
    null,
  );

  if (earliest === null) {
    return { ...empty, current };
  }

  const lowerBound = addDaysLocalDate(today, -(EASY_HISTORY_CHECKPOINTS * 7));
  const startDate = mondayOfWeek(earliest > lowerBound ? earliest : lowerBound);
  const fullContext = {
    ...base,
    activities: records.activities,
    strength: {
      sessions: records.strengthSessions,
      reviews: records.strengthReviews,
      followUps: records.followUps,
    },
    runReviews: records.runReviews,
  };
  const history: ReadinessCheckpoint[] = [];
  const counts: Record<ReadinessStatus, number> = { green: 0, amber: 0, red: 0 };
  const reasonWords: string[] = [];
  const seenReasons = new Set<string>();

  for (const reason of current.reasons) {
    if (!seenReasons.has(reason.message)) {
      seenReasons.add(reason.message);
      reasonWords.push(reason.message);
    }
  }

  for (let date = startDate; date <= today; date = addDaysLocalDate(date, 7)) {
    try {
      const result = computeReadiness({ ...fullContext, now: `${date}T12:00:00.000Z` });
      history.push({ date, status: result.status });
      counts[result.status] += 1;
      for (const reason of result.reasons) {
        if (!seenReasons.has(reason.message)) {
          seenReasons.add(reason.message);
          reasonWords.push(reason.message);
        }
      }
    } catch {
      // A checkpoint that cannot be computed is skipped; the rest of the line still renders.
    }
  }

  return { current, history, counts, reasonWords };
}

export interface TrendsModel {
  readonly records: DashboardRecords;
  readonly today: string;
  readonly volumes: readonly WeekVolume[];
  readonly easyPaces: TrainingPaces | null;
  readonly easyPoints: readonly EasyPacePoint[];
  readonly vdotPoints: readonly VdotPoint[];
  readonly vdotBaseline: BaselineVdot | null;
  readonly readiness: ReadinessHistoryModel;
  readonly feltRpe: FeltRpeModel;
  readonly painRows: readonly PainEntryRow[];
  readonly painGroups: readonly PainGroup[];
  readonly painTimelines: readonly PainTimeline[];
  readonly challenges: ChallengeFrequency;
}

/** Build every Trends derivation once per load. */
export function buildTrendsModel(services: AppServices, records: DashboardRecords): TrendsModel {
  const today = todayOf(services) ?? '';
  let baseline: BaselineVdot | null = null;
  let paces: TrainingPaces | null = null;

  if (records.profile !== null && today !== '') {
    try {
      baseline = selectBaselineVdot(records.profile.results, today);
      paces = baseline === null ? null : trainingPaces(baseline.vdot);
    } catch {
      baseline = null;
      paces = null;
    }
  }

  const painRows = painEntryRows(records.runReviews, records.strengthReviews);

  return {
    records,
    today,
    volumes: weeklyVolumes(records.plan, records.activities),
    easyPaces: paces,
    easyPoints: easyPacePoints(records.activities, paces),
    vdotPoints: vdotHistory(records.profile),
    vdotBaseline: baseline,
    readiness: readinessHistory(services, records),
    feltRpe: feltRpeModel(records.runReviews, records.strengthReviews),
    painRows,
    painGroups: groupPainEntries(painRows),
    painTimelines: painTimelines(painRows),
    challenges: challengeFrequency(records.runReviews, records.strengthReviews, today),
  };
}
