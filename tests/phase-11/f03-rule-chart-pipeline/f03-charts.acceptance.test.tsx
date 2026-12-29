/**
 * Phase 11 F03 — dashboard charts, 7E displays, review markers, adjust/refuse UI and
 * text-only rendering on the demo data (AC-F03-4, AC-F03-5; REQ-F03-6, REQ-F03-7).
 *
 * jsdom over the real screens mounted in the app route tree with the demo services injected
 * (seeded through `loadDemoData`). Every expected series length/value and every label comes
 * from the same records through the app's own model builders (`buildTrendsModel`,
 * `exerciseSessions`, `runReviewMarkerFields`, `feltStrengthWord`), the shared translations and
 * the engine registry — no re-implemented chart geometry and no synthetic parallel fixture.
 */
/** @vitest-environment jsdom */
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  adviceSchema,
  adjustmentSchema,
  createUlid,
  REVIEW_TRANSLATION_EN,
  type Plan,
  type RunReview,
  type StrengthReview,
} from '@coach/shared';
import type { SyncableRecord } from '@coach/storage';

import { clearAppliedInSession } from '../../../apps/web/src/advice/engine';
import { ruleWhy } from '../../../apps/web/src/advice/format';
import { loadDashboardRecords, loadPlanRecords } from '../../../apps/web/src/dashboard/records';
import {
  feltStrengthWord,
  runReviewMarkerFields,
  worstPainEntry,
} from '../../../apps/web/src/dashboard/ReviewMarkers';
import { buildTrendsModel } from '../../../apps/web/src/dashboard/trendsData';
import {
  exerciseAttempts,
  exerciseSessions,
} from '../../../apps/web/src/reviews/strength/ExerciseHistory';
import { exerciseName } from '../../../apps/web/src/reviews/strength/templates';
import { formatUiText, UI_TRANSLATION_EN } from '../../../apps/web/src/ui/translation';

import {
  clean,
  click,
  figureText,
  figures,
  h1s,
  linkHrefs,
  mainEl,
  mainText,
  buttonsMatching,
  renderAppAt,
  rowForText,
  selectTrendsTab,
  seriesPoints,
  seriesValues,
  stubFetch,
  svgAccessibleName,
  waitForCondition,
  type FetchDouble,
} from '../../phase-09/f04-plan-activity-trends-7e/f04-dom';
import {
  ACTION_NOW,
  ACTION_TODAY,
  DEMO_NOW,
  DEMO_TODAY,
  XSS_IMG,
  XSS_PAYLOAD,
  makeServices,
  seededDemo,
  sessionsOn,
} from './f03-fixtures';

const TEXT = UI_TRANSLATION_EN;
const REVIEW = REVIEW_TRANSLATION_EN;

let fetchDouble: FetchDouble | null = null;

beforeEach(() => {
  fetchDouble = stubFetch();
});

afterEach(() => {
  cleanup();
  fetchDouble?.restore();
  fetchDouble = null;
  clearAppliedInSession();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function figureTitled(title: string): HTMLElement {
  const found = figures().find(
    (figure) => clean(figure.querySelector('figcaption')?.textContent) === title,
  );
  if (found === undefined) {
    throw new Error(
      `No figure titled "${title}". Figures: ${figures()
        .map((figure) => clean(figure.querySelector('figcaption')?.textContent))
        .join(' | ')}`,
    );
  }
  return found;
}

function sectionByHeading(title: string): HTMLElement {
  const heading = Array.from(mainEl().querySelectorAll('h2, h3')).find(
    (candidate) => clean(candidate.textContent) === title,
  );
  if (heading === undefined) {
    throw new Error(`No heading "${title}" in main; main text: ${mainText().slice(0, 400)}`);
  }
  const section = heading.closest('section') ?? heading.parentElement;
  if (section === null) {
    throw new Error(`Heading "${title}" has no section parent`);
  }
  return section;
}

async function renderScreen(
  path: string,
  nowIso: string = DEMO_NOW,
): Promise<{
  harness: Awaited<ReturnType<typeof seededDemo>>['harness'];
  services: ReturnType<typeof makeServices>;
  writesAfterSeed: number;
}> {
  const { harness } = await seededDemo(DEMO_NOW);
  const services = makeServices(harness, nowIso);
  const writesAfterSeed = harness.writes.length;
  renderAppAt(path, services);
  return { harness, services, writesAfterSeed };
}

async function renderTrends(tab: 'training' | 'fitness' | 'recovery' = 'training'): Promise<{
  harness: Awaited<ReturnType<typeof seededDemo>>['harness'];
  services: ReturnType<typeof makeServices>;
  writesAfterSeed: number;
}> {
  const rendered = await renderScreen('/trends', DEMO_NOW);
  await waitForCondition(
    () =>
      mainEl().querySelectorAll('[role="tab"]').length >= 3 &&
      !/^Loading/i.test(mainText()) &&
      /volume/i.test(mainText()),
    'the demo Trends screen did not load',
  );
  if (tab !== 'training') {
    selectTrendsTab(tab === 'fitness' ? 'Fitness' : 'Recovery');
  }
  const expectedTitle =
    tab === 'training'
      ? TEXT.trends.volumeTitle
      : tab === 'fitness'
        ? TEXT.trends.easyPaceTitle
        : TEXT.trends.painMapTitle;
  await waitForCondition(
    () => mainText().includes(expectedTitle) && figures().length > 0 && !/^Loading/i.test(mainText()),
    `the demo Trends ${tab} tab did not load`,
  );
  return rendered;
}

function exerciseIdsOf(reviews: readonly StrengthReview[]): string[] {
  const ids = new Set<string>();
  for (const review of reviews) {
    for (const exercise of review.exercises) {
      if (exercise.skipped === true || exercise.sets.length === 0) {
        continue;
      }
      ids.add(exercise.exerciseId);
    }
  }
  return [...ids].sort();
}

function dotsIn(figure: HTMLElement): { date: string; value: number; status: string | null }[] {
  return Array.from(figure.querySelectorAll('svg [data-date]')).map((dot) => ({
    date: dot.getAttribute('data-date') ?? '',
    value: Number(dot.getAttribute('data-value')),
    status: dot.getAttribute('data-status'),
  }));
}

/* -------------------------------------------------------------------------- */
/* AC-F03-4 — every dashboard chart on the demo data                          */
/* -------------------------------------------------------------------------- */

describe('AC-F03-4 — Trends charts rendered from the demo records', () => {
  it('weekly volume vs plan: planned and actual series match the model and no empty state', async () => {
    const { harness, services, writesAfterSeed } = await renderTrends();
    const records = await loadDashboardRecords(services);
    const model = buildTrendsModel(services, records);

    expect(model.volumes).toHaveLength(12);
    const figure = figureTitled(TEXT.trends.volumeTitle);
    expect(figureText(figure)).not.toContain(TEXT.trends.volumeEmpty);
    expect(seriesValues('planned', figure)).toStrictEqual(
      model.volumes.map((week) => week.plannedKm),
    );
    const actual = model.volumes
      .filter((week) => week.actualKm > 0)
      .map((week) => round1(week.actualKm));
    expect(actual.length).toBeGreaterThan(0);
    expect(seriesValues('actual', figure)).toStrictEqual(actual);
    expect(figureText(figure)).toContain(`${model.volumes.length} weeks compared`);
    expect(mainText()).toContain(TEXT.trends.volumePlannedSeries);
    expect(mainText()).toContain(TEXT.trends.volumeActualSeries);
    expect(svgAccessibleName(figure.querySelector('svg') as Element)).toBe(TEXT.trends.volumeAria);
    expect(harness.writes.length).toBe(writesAfterSeed);
    expect(fetchDouble?.nonHealthUrls()).toStrictEqual([]);
  });

  it('long-run progress: planned longest and actual longest series match the model', async () => {
    const { harness, services, writesAfterSeed } = await renderTrends();
    const records = await loadDashboardRecords(services);
    const model = buildTrendsModel(services, records);

    const figure = figureTitled(TEXT.trends.longRunTitle);
    expect(figureText(figure)).not.toContain(TEXT.trends.longRunEmpty);
    const planned = model.volumes.map((week) => round1(week.plannedLongM / 1000));
    const actual = model.volumes
      .filter((week) => week.actualLongM !== null && week.actualLongM > 0)
      .map((week) => round1((week.actualLongM as number) / 1000));
    expect(seriesValues('plannedLong', figure)).toStrictEqual(planned);
    expect(seriesValues('actualLong', figure)).toStrictEqual(actual);
    expect(figureText(figure)).toContain(`${model.volumes.length} weeks compared`);
    expect(harness.writes.length).toBe(writesAfterSeed);
  });

  it('easy-pace trend: every derived easy point is plotted with the derived range text', async () => {
    const { harness, services, writesAfterSeed } = await renderTrends('fitness');
    const records = await loadDashboardRecords(services);
    const model = buildTrendsModel(services, records);

    expect(model.easyPoints.length).toBeGreaterThan(0);
    const figure = figureTitled(TEXT.trends.easyPaceTitle);
    expect(figureText(figure)).not.toContain(TEXT.trends.easyPaceEmpty);
    const points = seriesPoints('easyPace', figure);
    expect(points).toHaveLength(model.easyPoints.length);
    expect(points.map((point) => ({ date: point.date, value: point.value }))).toStrictEqual(
      model.easyPoints.map((point) => ({ date: point.date, value: point.paceSecPerKm })),
    );
    expect(figureText(figure)).toContain(`${model.easyPoints.length} easy runs from`);
    expect(mainText()).toContain('Derived easy pace range:');
    expect(harness.writes.length).toBe(writesAfterSeed);
  });

  it('VDOT trend: the profile results render as the VDOT series with the baseline summary', async () => {
    const { harness, services, writesAfterSeed } = await renderTrends('fitness');
    const records = await loadDashboardRecords(services);
    const model = buildTrendsModel(services, records);

    expect(model.vdotPoints.length).toBeGreaterThan(0);
    const figure = figureTitled(TEXT.trends.vdotTitle);
    expect(figureText(figure)).not.toContain(TEXT.trends.vdotEmpty);
    const points = seriesPoints('vdot', figure);
    expect(points).toHaveLength(model.vdotPoints.length);
    expect(points.map((point) => ({ date: point.date, value: point.value }))).toStrictEqual(
      model.vdotPoints.map((point) => ({ date: point.date, value: point.vdot })),
    );
    expect(figureText(figure)).toContain(`VDOT from ${model.vdotPoints.length} race results`);
    expect(harness.writes.length).toBe(writesAfterSeed);
  });

  it('readiness shows the status, every reason and the load-ratio reason with green/amber/red history counts', async () => {
    const { harness, services, writesAfterSeed } = await renderTrends('recovery');
    const records = await loadDashboardRecords(services);
    const model = buildTrendsModel(services, records);
    const current = model.readiness.current;

    expect(current).not.toBeNull();
    if (current === null) {
      return;
    }
    expect(['green', 'amber', 'red']).toContain(current.status);
    expect(current.reasons.length).toBeGreaterThan(0);
    expect(model.readiness.counts.green).toBeGreaterThan(0);
    expect(model.readiness.counts.amber).toBeGreaterThan(0);
    expect(model.readiness.counts.red).toBeGreaterThan(0);

    const section = sectionByHeading(TEXT.trends.readinessHeading);
    const readinessCard = section.querySelector('[data-status]');
    expect(readinessCard).not.toBeNull();
    expect(readinessCard?.getAttribute('data-status')).toBe(current.status);
    expect(clean(section.textContent)).toContain(
      formatUiText(TEXT.trends.statusLine, {
        status: TEXT.trends.readinessStatuses[current.status],
      }),
    );
    expect(clean(section.textContent)).toContain(TEXT.trends.readinessReasonsHeading);
    for (const reason of current.reasons) {
      expect(clean(section.textContent), `readiness reason ${reason.code}`).toContain(
        reason.message,
      );
    }

    const loadRatio = model.readiness.reasonWords.filter((reason) => /weekly average/.test(reason));
    expect(loadRatio.length, 'expected a load-ratio readiness reason').toBeGreaterThan(0);
    expect(mainText()).toContain(loadRatio[0]);
    for (const status of ['green', 'amber', 'red'] as const) {
      expect(mainText()).toContain(TEXT.trends.readinessStatuses[status]);
    }
    expect(harness.writes.length).toBe(writesAfterSeed);
  });

  it('felt-strength and RPE over time: all three series match the model', async () => {
    const { harness, services, writesAfterSeed } = await renderTrends('recovery');
    const records = await loadDashboardRecords(services);
    const model = buildTrendsModel(services, records);

    const figure = figureTitled(TEXT.trends.feltRpeTitle);
    expect(figureText(figure)).not.toContain(TEXT.trends.feltRpeEmpty);
    const cases = [
      ['runFelt', model.feltRpe.runFelt],
      ['runRpe', model.feltRpe.runRpe],
      ['strengthFelt', model.feltRpe.strengthFelt],
    ] as const;
    for (const [seriesId, expected] of cases) {
      const points = seriesPoints(seriesId, figure);
      expect(points).toHaveLength(expected.length);
      expect(points.map((point) => ({ date: point.date, value: point.value }))).toStrictEqual(
        expected.map((point) => ({ date: point.date, value: point.value })),
      );
    }
    expect(model.feltRpe.runFelt.length).toBeGreaterThan(0);
    expect(model.feltRpe.runRpe.length).toBeGreaterThan(0);
    expect(model.feltRpe.strengthFelt.length).toBeGreaterThan(0);
    expect(figureText(figure)).toContain(`${model.feltRpe.runReviewCount} run reviews`);
    expect(svgAccessibleName(figure.querySelector('svg') as Element)).toBe(TEXT.trends.feltRpeAria);
    expect(harness.writes.length).toBe(writesAfterSeed);
  });

  it('pain map groups the left-calf entries by area and side and draws its per-area timeline', async () => {
    const { harness, services, writesAfterSeed } = await renderTrends('recovery');
    const records = await loadDashboardRecords(services);
    const model = buildTrendsModel(services, records);

    expect(model.painRows.length).toBeGreaterThan(0);
    expect(model.painGroups.some((group) => group.area === 'calf' && group.side === 'left')).toBe(
      true,
    );
    const groups = Array.from(mainEl().querySelectorAll('[data-area][data-side]'));
    expect(
      groups.map(
        (group) => `${group.getAttribute('data-area')}:${group.getAttribute('data-side')}`,
      ),
    ).toStrictEqual(model.painGroups.map((group) => `${group.area}:${group.side}`));
    const calfGroup = groups.find(
      (group) =>
        group.getAttribute('data-area') === 'calf' && group.getAttribute('data-side') === 'left',
    ) as Element;
    expect(calfGroup).toBeDefined();
    const calfText = clean(calfGroup.textContent);
    expect(calfText).toContain(REVIEW.bodyAreas.calf);
    expect(calfText).toContain(REVIEW.painSides.left);
    for (const entry of model.painGroups.find((group) => group.area === 'calf')?.entries ?? []) {
      expect(calfText).toContain(
        formatUiText(TEXT.trends.painEntryLine, {
          date: entry.date,
          severity: String(entry.severity),
          level: REVIEW.painLabels[entry.derivedLevel],
        }),
      );
    }

    const timelineFigure = figureTitled(
      formatUiText(TEXT.trends.painTimelineHeading, { area: REVIEW.bodyAreas.calf }),
    );
    const expectedTimeline = model.painTimelines.find((timeline) => timeline.area === 'calf');
    expect(expectedTimeline).toBeDefined();
    const dots = dotsIn(timelineFigure);
    expect(dots).toHaveLength(expectedTimeline?.points.length ?? 0);
    expect(dots.map((dot) => ({ date: dot.date, value: dot.value }))).toStrictEqual(
      (expectedTimeline?.points ?? []).map((point) => ({
        date: point.date,
        value: point.value,
      })),
    );
    expect(harness.writes.length).toBe(writesAfterSeed);
  });

  it('challenge frequency for the last 6 weeks: histogram bars and labels match the model', async () => {
    const { harness, services, writesAfterSeed } = await renderTrends('recovery');
    const records = await loadDashboardRecords(services);
    const model = buildTrendsModel(services, records);

    expect(model.challenges.entries.length).toBeGreaterThan(0);
    const figure = figureTitled(TEXT.trends.challengeTitle);
    expect(figureText(figure)).not.toContain(TEXT.trends.challengeEmpty);
    expect(seriesValues('counts', figure)).toStrictEqual(
      model.challenges.entries.map((entry) => entry.count),
    );
    const ids = Array.from(figure.querySelectorAll('[data-series="counts"] [data-id]')).map(
      (node) => node.getAttribute('data-id'),
    );
    expect(ids).toStrictEqual(model.challenges.entries.map((entry) => `${entry.kind}:${entry.id}`));

    const section = sectionByHeading(TEXT.trends.challengeTitle);
    const sectionText = clean(section.textContent);
    for (const entry of model.challenges.entries) {
      expect(sectionText).toContain(
        formatUiText(TEXT.trends.challengeLine, {
          label: entry.label,
          count: String(entry.count),
        }),
      );
    }
    const total = model.challenges.entries.reduce((sum, entry) => sum + entry.count, 0);
    expect(figureText(figure)).toContain(
      formatUiText(TEXT.trends.challengeSummary, {
        total: String(total),
        reviews: String(model.challenges.reviewCount),
      }),
    );
    expect(harness.writes.length).toBe(writesAfterSeed);
  });

  it('per-exercise strength progress: every RIR-bearing exercise renders weights, reps and RIR', async () => {
    const { harness, services, writesAfterSeed } = await renderTrends('recovery');
    const records = await loadDashboardRecords(services);
    const model = buildTrendsModel(services, records);
    const live = model.records.strengthReviews.filter((review) => review.deletedAt === null);
    const ids = exerciseIdsOf(live);

    expect(ids.length).toBeGreaterThan(0);
    expect(ids).toContain('back_squat');
    expect(mainText()).not.toContain(TEXT.trends.exerciseEmpty);
    const progressSection = sectionByHeading(TEXT.trends.exerciseHeading);

    for (const exerciseId of ids) {
      const name = exerciseName(exerciseId);
      const heading = Array.from(progressSection.querySelectorAll('h3')).find(
        (candidate) => clean(candidate.textContent) === name,
      );
      expect(heading, `exercise ${exerciseId} heading`).toBeDefined();
      const container = heading?.parentElement as HTMLElement;
      const sessions = exerciseSessions(live, exerciseId);
      expect(sessions.length, `exercise ${exerciseId} sessions`).toBeGreaterThan(0);
      const weightDates = Array.from(
        container.querySelectorAll('[data-series="weight"] [data-date]'),
      ).map((node) => node.getAttribute('data-date'));
      const repsDates = Array.from(
        container.querySelectorAll('[data-series="reps"] [data-date]'),
      ).map((node) => node.getAttribute('data-date'));
      expect(weightDates, `exercise ${exerciseId} weight points`).toStrictEqual(
        sessions.map((session) => session.date),
      );
      expect(repsDates, `exercise ${exerciseId} reps points`).toStrictEqual(
        sessions.map((session) => session.date),
      );
      const latestRir = exerciseAttempts(live, exerciseId).find(
        (attempt) => attempt.repsInReserve !== undefined,
      )?.repsInReserve;
      expect(latestRir, `exercise ${exerciseId} RIR`).toBeDefined();
      expect(container.textContent).toContain(
        formatUiText(TEXT.trends.exerciseRepsInReserve, { values: String(latestRir) }),
      );
      expect(container.textContent).toContain('weight');
      expect(container.textContent).toContain('Reps');
    }
    expect(harness.writes.length).toBe(writesAfterSeed);
  });

  it('readiness history: weekly checkpoints, statuses, counts and reasons match the model', async () => {
    const { harness, services, writesAfterSeed } = await renderTrends('recovery');
    const records = await loadDashboardRecords(services);
    const model = buildTrendsModel(services, records);
    const history = model.readiness.history;

    expect(history.length).toBeGreaterThan(0);
    const figure = figureTitled(TEXT.trends.readinessHistoryTitle);
    expect(figureText(figure)).not.toContain(TEXT.trends.readinessHistoryEmpty);
    const dots = dotsIn(figure);
    expect(dots).toHaveLength(history.length);
    expect(dots.map((dot) => dot.date)).toStrictEqual(history.map((checkpoint) => checkpoint.date));
    expect(dots.map((dot) => dot.status)).toStrictEqual(
      history.map((checkpoint) => checkpoint.status),
    );
    expect([...new Set(dots.map((dot) => dot.status))].sort()).toStrictEqual([
      'amber',
      'green',
      'red',
    ]);
    expect(figureText(figure)).toContain(`${history.length} weekly checkpoints`);

    const section = sectionByHeading(TEXT.trends.readinessHistoryTitle);
    const sectionText = clean(section.textContent);
    for (const status of ['green', 'amber', 'red'] as const) {
      expect(sectionText).toContain(
        formatUiText(TEXT.trends.readinessCount, {
          status: TEXT.trends.readinessStatuses[status],
          count: String(model.readiness.counts[status]),
        }),
      );
    }
    expect(sectionText).toContain('Reasons seen:');
    for (const reason of model.readiness.reasonWords) {
      expect(sectionText, `readiness history reason`).toContain(reason);
    }
    expect(svgAccessibleName(figure.querySelector('svg') as Element)).toBe(
      TEXT.trends.readinessHistoryAria,
    );
    expect(harness.writes.length).toBe(writesAfterSeed);
  });
});

/* -------------------------------------------------------------------------- */
/* Review markers on Plan / Activity                                          */
/* -------------------------------------------------------------------------- */

function markerLines(review: RunReview): { pain: string | null; felt: string; rpe: string } {
  const fields = runReviewMarkerFields(review);
  if (fields === null) {
    throw new Error('fixture: the chosen demo run review has no marker fields');
  }
  const worst = worstPainEntry(fields.pain);
  return {
    pain:
      worst === null
        ? null
        : formatUiText(TEXT.reviewMarkers.pain, {
            level: REVIEW.painLabels[review.painLevel],
            area: REVIEW.bodyAreas[worst.area],
            side: REVIEW.painSides[worst.side],
            severity: String(worst.severity),
          }),
    felt:
      fields.feltStrength === null
        ? ''
        : formatUiText(TEXT.reviewMarkers.feltStrength, {
            word: feltStrengthWord(fields.feltStrength) ?? '',
            value: String(fields.feltStrength),
          }),
    rpe:
      fields.rpe === null
        ? ''
        : formatUiText(TEXT.reviewMarkers.rpe, { value: String(fields.rpe) }),
  };
}

describe('AC-F03-4 / AC-F03-5 — review markers and Advice/Home/Strength screens', () => {
  it('Plan renders the review markers of the demo reviews on their plan rows', async () => {
    const { harness, services, writesAfterSeed } = await renderScreen('/plan', DEMO_NOW);
    await waitForCondition(
      () => mainText().includes(TEXT.plan.weeksHeading) && /Week 12/.test(mainText()),
      'the demo Plan screen did not load',
    );

    const records = await loadPlanRecords(services);
    expect(records.plan).not.toBeNull();
    const painReview = records.runReviews.find(
      (review) =>
        review.deletedAt === null && review.painLevel === 'pain' && review.pain.length > 0,
    );
    expect(painReview, 'expected a pain run review in the demo records').toBeDefined();
    if (painReview === undefined) {
      return;
    }
    const lines = markerLines(painReview);
    expect(lines.pain, 'pain marker line').not.toBeNull();
    expect(mainText()).toContain(lines.pain as string);
    expect(mainText()).toContain(lines.felt);
    expect(mainText()).toContain(lines.rpe);

    const strengthReview = records.strengthReviews.find(
      (review) => review.deletedAt === null && review.challenges.length > 0,
    );
    expect(strengthReview).toBeDefined();
    if (strengthReview !== undefined) {
      expect(mainText()).toContain(
        formatUiText(TEXT.reviewMarkers.feltStrength, {
          word: feltStrengthWord(strengthReview.strengthFeel) ?? '',
          value: String(strengthReview.strengthFeel),
        }),
      );
      expect(mainText()).toContain(
        formatUiText(TEXT.reviewMarkers.rpe, { value: String(strengthReview.rpe) }),
      );
    }

    const challengeReview = records.runReviews.find(
      (review) => review.deletedAt === null && review.challenges.length > 0,
    );
    expect(challengeReview).toBeDefined();
    if (challengeReview !== undefined) {
      expect(mainText()).toContain('Challenges:');
      const challengeId = challengeReview.challenges[0] as keyof typeof REVIEW.challenges;
      const chipLabel = REVIEW.challenges[challengeId]?.label;
      expect(chipLabel, `challenge label for ${String(challengeId)}`).toBeDefined();
      expect(mainText()).toContain(chipLabel as string);
    }
    expect(h1s()).toHaveLength(1);
    expect(harness.writes.length).toBe(writesAfterSeed);
  });

  it('Activity detail renders the linked review markers of its demo review as text', async () => {
    const { harness } = await seededDemo(DEMO_NOW);
    const services = makeServices(harness, DEMO_NOW);
    const writesAfterSeed = harness.writes.length;
    const records = await loadDashboardRecords(services);
    const painReview = records.runReviews.find(
      (review) =>
        review.deletedAt === null &&
        review.painLevel === 'pain' &&
        review.activityId !== null &&
        review.pain.length > 0,
    );
    expect(painReview, 'expected a demo pain review linked to an activity').toBeDefined();
    if (painReview === undefined) {
      return;
    }
    const activity = records.activities.find((item) => item.id === painReview.activityId);
    expect(activity).toBeDefined();
    if (activity === undefined) {
      return;
    }

    renderAppAt(`/activity/${activity.id}`, services);
    await waitForCondition(
      () =>
        mainText().includes(TEXT.reviewMarkers.challengesLabel) ||
        mainText().includes('Pain marker:') ||
        mainText().includes(TEXT.reviewMarkers.rpe),
      'the demo Activity detail did not load',
    );

    const lines = markerLines(painReview);
    expect(lines.pain, 'linked pain marker').not.toBeNull();
    expect(mainText()).toContain(lines.pain as string);
    expect(mainText()).toContain(lines.rpe);
    expect(mainText()).toContain(TEXT.activity.reviewHeading);
    expect(figures().length).toBeGreaterThanOrEqual(2);
    expect(h1s()).toHaveLength(1);
    expect(harness.writes.length).toBe(writesAfterSeed);
  });

  it('HomeDashboard and StrengthLog render the demo Today, last activity, advice, adjustments and strength data', async () => {
    const { harness } = await seededDemo(DEMO_NOW);
    const services = makeServices(harness, ACTION_NOW);

    renderAppAt('/', services);
    await waitForCondition(
      () =>
        mainText().includes(TEXT.dashboard.todayHeading) &&
        mainText().includes(TEXT.dashboard.adjustmentsHeading) &&
        (harness.records('advice') as unknown[]).length > 0 &&
        (harness.records('adjustments') as unknown[]).length > 0 &&
        !/^Loading/i.test(mainText()),
      'the demo Home dashboard did not load',
    );

    const plan = (await loadPlanRecords(services)).plan as Plan;
    const todaySessions = sessionsOn(plan, ACTION_TODAY);
    expect(todaySessions.length, 'expected a planned session on ACTION_TODAY').toBeGreaterThan(0);
    for (const session of todaySessions) {
      expect(mainText()).toContain(session.title);
    }
    expect(mainText()).toContain(TEXT.dashboard.lastActivityHeading);
    expect(linkHrefs().some((href) => href.startsWith('/activity/'))).toBe(true);

    const adviceRecords = harness.records('advice') as unknown as {
      id: string;
      ruleId: string | null;
      message: string;
    }[];
    expect(adviceRecords.length).toBeGreaterThan(0);
    const shownAdvice = adviceRecords.filter((row) => mainText().includes(row.message));
    expect(
      shownAdvice.length,
      'at least one stored advice message is on the Home card',
    ).toBeGreaterThan(0);
    const homeAdvice = shownAdvice[0];
    const why = ruleWhy(homeAdvice.ruleId);
    if (why !== null) {
      expect(mainText()).toContain(formatUiText(TEXT.engine.why, { why }));
    }
    expect(buttonsMatching(/accept/i).length).toBeGreaterThan(0);
    expect(buttonsMatching(/reject/i).length).toBeGreaterThan(0);
    expect(fetchDouble?.nonHealthUrls()).toStrictEqual([]);

    cleanup();
    const writesBeforeStrength = harness.writes.length;
    renderAppAt('/strength', services);
    await waitForCondition(
      () =>
        mainText().includes(TEXT.strengthLog.templatesHeading) &&
        mainText().includes(TEXT.strengthLog.recentHeading) &&
        !/^Loading/i.test(mainText()),
      'the demo Strength log did not load',
    );

    const dashboard = await loadDashboardRecords(services);
    expect(dashboard.strengthReviews.length).toBeGreaterThan(0);
    for (const template of ['A', 'B', 'C']) {
      expect(mainText()).toContain(formatUiText(TEXT.strengthLog.templateHeading, { template }));
    }
    const plannedStrength = dashboard.plan?.weeks
      .flatMap((week) => week.sessions)
      .filter((session) => session.slot === 'strength');
    expect(plannedStrength?.length ?? 0).toBeGreaterThan(0);
    for (const session of (plannedStrength ?? []).slice(0, 3)) {
      expect(mainText()).toContain(
        formatUiText(TEXT.strengthLog.plannedDate, { date: session.date, title: session.title }),
      );
    }
    const recent = dashboard.strengthReviews.filter((review) => review.deletedAt === null);
    expect(recent.length).toBeGreaterThan(0);
    for (const review of recent.slice(0, 3)) {
      expect(mainText()).toContain(
        formatUiText(TEXT.strengthLog.strengthFeel, {
          word: feltStrengthWord(review.strengthFeel) ?? '',
          value: String(review.strengthFeel),
        }),
      );
      expect(mainText()).toContain(
        formatUiText(TEXT.strengthLog.rpe, { value: String(review.rpe) }),
      );
    }
    expect(harness.writes.length).toBe(writesBeforeStrength);
    expect(fetchDouble?.nonHealthUrls()).toStrictEqual([]);
  });

  it('Advice tab lists every stored advice line with its severity, rule id and registry why', async () => {
    const { harness } = await renderScreen('/advice', ACTION_NOW);
    await waitForCondition(
      () =>
        (harness.records('advice') as unknown[]).length > 0 &&
        mainText().includes(TEXT.advice.listHeading) &&
        mainText().includes(TEXT.advice.adjustmentsHeading) &&
        !/^Loading/i.test(mainText()),
      'the demo Advice tab did not load',
    );
    expect(mainText()).not.toContain(TEXT.advice.engineError);

    const rows = harness.records('advice') as unknown as {
      ruleId: string | null;
      severity: 'info' | 'warn' | 'alert';
      message: string;
    }[];
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(mainText()).toContain(row.message);
      expect(mainText()).toContain(row.ruleId ?? '');
      expect(mainText()).toContain(TEXT.engine.severities[row.severity]);
      const why = ruleWhy(row.ruleId);
      if (why !== null) {
        expect(mainText()).toContain(formatUiText(TEXT.engine.why, { why }));
      }
    }
    expect(h1s()).toHaveLength(1);
  });

  it('Advice tab Accept / Reject / Undo: accept changes the plan with diff, reject leaves it, undo restores it and Undo is offered only for the most recent accepted adjustment', async () => {
    const { harness } = await seededDemo(DEMO_NOW);
    const services = makeServices(harness, ACTION_NOW);
    const initialPlan = (await loadPlanRecords(services)).plan as Plan;

    renderAppAt('/advice', services);
    await waitForCondition(
      () =>
        (harness.records('adjustments') as unknown[]).some((row) => {
          const record = row as { ruleId?: string; status?: string };
          return record.ruleId === 'R08' && record.status === 'proposed';
        }) &&
        (harness.records('adjustments') as unknown[]).some((row) => {
          const record = row as { ruleId?: string; status?: string };
          return record.ruleId === 'R17' && record.status === 'proposed';
        }) &&
        buttonsMatching(/accept/i).length > 0,
      'the demo Advice adjustments did not load',
    );

    const adjustments = harness.records('adjustments') as unknown as {
      id: string;
      ruleId: string | null;
      status: string;
      reason: string;
    }[];
    const r08 = adjustments.find((row) => row.ruleId === 'R08' && row.status === 'proposed');
    const r17 = adjustments.find((row) => row.ruleId === 'R17' && row.status === 'proposed');
    expect(r08).toBeDefined();
    expect(r17).toBeDefined();
    if (r08 === undefined || r17 === undefined) {
      return;
    }

    const r08Card = rowForText(r08.reason);
    expect(r08Card, 'R08 adjustment card').not.toBeNull();
    if (r08Card === null) {
      return;
    }
    const acceptButton = buttonsIn(r08Card).find(
      (button) => buttonName(button) === TEXT.engine.accept,
    );
    expect(acceptButton).toBeDefined();
    if (acceptButton === undefined) {
      return;
    }
    expect(acceptButton.disabled).toBe(false);
    const plansBeforeAccept = harness.records('plans').length;
    click(acceptButton);

    await waitForCondition(
      () =>
        harness.records('plans').length === plansBeforeAccept + 1 &&
        (harness.records('adjustments') as unknown[]).some((row) => {
          const record = row as { id?: string; status?: string };
          return record.id === r08.id && record.status === 'accepted';
        }),
      'Accept did not write the new plan version and mark the adjustment accepted',
    );
    await waitForCondition(
      () => mainText().includes(TEXT.engine.diffHeading),
      'the accepted adjustment diff was not rendered',
    );
    const afterAccept = harness.records('adjustments') as unknown as {
      id: string;
      status: string;
    }[];
    expect(afterAccept.find((row) => row.id === r08.id)?.status).toBe('accepted');
    const acceptedPlan = [...(harness.records('plans') as unknown as Plan[])].sort(
      (left, right) => right.version - left.version,
    )[0] as Plan;
    expect(acceptedPlan.version).toBeGreaterThan(initialPlan.version);
    expect(JSON.stringify(acceptedPlan.weeks)).not.toBe(JSON.stringify(initialPlan.weeks));

    // Undo is offered for the most recent accepted adjustment (R08) only.
    expect(buttonsMatching(/undo/i)).toHaveLength(1);
    const refreshedR08Card = rowForText(r08.reason) as HTMLElement;
    expect(
      buttonsIn(refreshedR08Card).some((button) => buttonName(button) === TEXT.engine.undo),
    ).toBe(true);

    // Reject a second proposal: no plan change, status rejected.
    const r17Card = rowForText(r17.reason);
    expect(r17Card, 'R17 adjustment card').not.toBeNull();
    if (r17Card === null) {
      return;
    }
    const rejectButton = buttonsIn(r17Card).find(
      (button) => buttonName(button) === TEXT.engine.reject,
    );
    expect(rejectButton).toBeDefined();
    if (rejectButton === undefined) {
      return;
    }
    const plansBeforeReject = harness.records('plans');
    click(rejectButton);
    await waitForCondition(
      () =>
        (harness.records('adjustments') as unknown[]).some((row) => {
          const record = row as { id?: string; status?: string };
          return record.id === r17.id && record.status === 'rejected';
        }),
      'Reject did not set the adjustment rejected',
    );
    expect(JSON.stringify(harness.records('plans'))).toBe(JSON.stringify(plansBeforeReject));

    // Undo the most recent accepted adjustment: previous plan restored as a new version.
    const undoButton = buttonsIn(rowForText(r08.reason) as HTMLElement).find(
      (button) => buttonName(button) === TEXT.engine.undo,
    );
    expect(undoButton).toBeDefined();
    if (undoButton === undefined) {
      return;
    }
    const planCountBeforeUndo = harness.records('plans').length;
    click(undoButton);
    await waitForCondition(
      () =>
        harness.records('plans').length === planCountBeforeUndo + 1 &&
        (harness.records('adjustments') as unknown[]).some((row) => {
          const record = row as { id?: string; status?: string };
          return record.id === r08.id && record.status === 'proposed';
        }),
      'Undo did not restore the previous plan and return the adjustment to proposed',
    );
    const undone = (
      harness.records('adjustments') as unknown as {
        id: string;
        status: string;
        appliedAt: string | null;
      }[]
    ).find((row) => row.id === r08.id);
    expect(undone?.status).toBe('proposed');
    expect(undone?.appliedAt).toBeNull();
    const restoredPlan = [...(harness.records('plans') as unknown as Plan[])].sort(
      (left, right) => right.version - left.version,
    )[0] as Plan;
    expect(JSON.stringify(restoredPlan.weeks)).toBe(JSON.stringify(initialPlan.weeks));
    await waitForCondition(
      () => buttonsMatching(/undo/i).length === 0,
      'Undo was still offered after the only accepted adjustment was undone',
    );
    expect(buttonsMatching(/undo/i)).toHaveLength(0);
    expect(
      buttonsIn(rowForText(r08.reason) as HTMLElement).some(
        (button) => buttonName(button) === TEXT.engine.undo,
      ),
    ).toBe(false);
    expect(harness.deletes).toStrictEqual([]);
  });

  it('a guardrail-refused demo proposal renders a disabled Accept with its violation list', async () => {
    const { harness } = await renderScreen('/advice', ACTION_NOW);
    await waitForCondition(
      () =>
        (harness.records('adjustments') as unknown[]).some((row) => {
          const record = row as { ruleId?: string; status?: string };
          return record.ruleId === 'R22' && record.status === 'proposed';
        }) && buttonsMatching(/accept/i).length > 0,
      'the refused demo proposal did not load',
    );

    const adjustments = harness.records('adjustments') as unknown as {
      id: string;
      ruleId: string | null;
      reason: string;
      status: string;
    }[];
    const refused = adjustments.find((row) => row.ruleId === 'R22' && row.status === 'proposed');
    expect(refused, 'refused R22 demo proposal').toBeDefined();
    if (refused === undefined) {
      return;
    }
    await waitForCondition(
      () => mainText().includes(refused.reason),
      'the refused adjustment card did not appear',
    );

    const card = rowForText(refused.reason) as HTMLElement;
    const acceptButton = buttonsIn(card).find(
      (button) => buttonName(button) === TEXT.engine.accept,
    );
    expect(acceptButton, 'refused proposal Accept button').toBeDefined();
    if (acceptButton === undefined) {
      return;
    }
    expect(acceptButton.disabled).toBe(true);
    const describedBy = acceptButton.getAttribute('aria-describedby');
    expect(describedBy).toBeTruthy();
    const alert = document.getElementById(describedBy as string);
    expect(alert?.getAttribute('role')).toBe('alert');
    expect(alert?.textContent).toBe(TEXT.engine.acceptBlocked);
    expect(card.textContent).toContain('param_out_of_range');
    expect(harness.records('plans')).toHaveLength(1);
  });

  it('hostile note strings render as text in the advice and adjustment rows with no HTML sink', async () => {
    const { harness } = await seededDemo(DEMO_NOW);
    const firstId = createUlid(Date.parse(DEMO_NOW), () => new Uint8Array(10).fill(9));
    const secondId = createUlid(Date.parse(DEMO_NOW), () => new Uint8Array(10).fill(10));
    const envelope = {
      schemaVersion: 1 as const,
      createdAt: DEMO_NOW,
      updatedAt: DEMO_NOW,
      deletedAt: null,
    };
    const hostileAdvice = adviceSchema.parse({
      ...envelope,
      id: firstId,
      source: 'engine',
      ruleId: 'R09',
      severity: 'info',
      message: `Hostile note ${XSS_IMG} ${XSS_PAYLOAD}`,
      date: DEMO_TODAY,
      plannedSessionId: null,
      activityId: null,
    });
    const hostileAdjustment = adjustmentSchema.parse({
      ...envelope,
      id: secondId,
      type: 'reduce_volume',
      params: { pct: 10 },
      reason: `Hostile reason ${XSS_IMG} ${XSS_PAYLOAD}`,
      source: 'engine',
      ruleId: 'R04',
      status: 'proposed',
      targetSessionId: null,
      targetWeekNo: 12,
      appliedAt: null,
    });
    harness.seed('advice', [hostileAdvice as unknown as SyncableRecord]);
    harness.seed('adjustments', [hostileAdjustment as unknown as SyncableRecord]);

    const services = makeServices(harness, ACTION_NOW);
    renderAppAt('/advice', services);
    await waitForCondition(
      () => mainText().includes(XSS_IMG) && mainText().includes(XSS_PAYLOAD),
      'the hostile note text did not render',
    );

    expect(mainText()).toContain(hostileAdvice.message);
    expect(mainText()).toContain(hostileAdjustment.reason);
    expect(mainEl().querySelector('img')).toBeNull();
    expect(mainEl().querySelector('script')).toBeNull();
    expect(mainEl().querySelector('[onerror]')).toBeNull();
    expect(mainEl().innerHTML).not.toMatch(/<img\b|<script\b/i);
    expect(mainText()).toContain(TEXT.engine.diffHeading);
  });
});

/* -------------------------------------------------------------------------- */
/* Small local DOM helpers (no chart geometry is re-implemented here)          */
/* -------------------------------------------------------------------------- */

function buttonsIn(root: ParentNode): HTMLButtonElement[] {
  return Array.from(root.querySelectorAll('button'));
}

function buttonName(button: HTMLButtonElement): string {
  return clean(button.getAttribute('aria-label') ?? button.textContent);
}
