/**
 * F04 — Trends: weekly volume vs plan, long-run progress, easy-pace trend, VDOT
 * history and the readiness card, all checked against the package/engine oracles
 * (AC-F04-5; REQ-F04-5; DR-110 C).
 */
/** @vitest-environment jsdom */
import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { vdotFromResult } from '@coach/fitness';
import { formatPace } from '@coach/shared';

import { formatNumber } from '../../../apps/web/src/ui/formatters';

import {
  NOW,
  PAIN_KNEE_LEFT_5,
  PROFILE_RESULTS,
  makePainRunReview,
  oracleReadiness,
  reasonShown,
  seedCoreOwner,
} from './f04-fixtures';
import {
  mainEl,
  mainText,
  renderAppAt,
  selectTrendsTab,
  seriesPoints,
  seriesValues,
  stubFetch,
  waitForCondition,
  type FetchDouble,
} from './f04-dom';

let fetchDouble: FetchDouble | null = null;

function installFetch(): FetchDouble {
  fetchDouble ??= stubFetch();
  return fetchDouble;
}

afterEach(() => {
  cleanup();
  fetchDouble?.restore();
  fetchDouble = null;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AC-F04-5 — weekly volume vs plan and long-run progress', () => {
  it('shows planned vs actual weekly km (17/23/31 vs 11/5/0) and planned vs actual long runs (8/12/10 vs 8/5)', async () => {
    installFetch();
    const seed = seedCoreOwner();
    renderAppAt('/trends', seed.services);

    await waitForCondition(
      () => /volume/i.test(mainText()) && seriesValues('planned').length === 3,
      'the weekly volume vs plan chart did not load',
    );

    const text = mainText();
    // The chart plots one planned and one actual value per week (week 3 actual is 0 km, so its
    // bar draws nothing and the visible summary carries it); every value is the fixture oracle.
    expect(seriesValues('planned'), 'planned weekly km per week').toEqual([17, 23, 31]);
    expect(seriesValues('actual'), 'actual weekly km per week (11 / 5, week 3 = 0)').toEqual([
      11, 5,
    ]);
    expect(text, 'planned total in the summary').toMatch(/planned\s*71\s*km/i);
    expect(text, 'actual total in the summary').toMatch(/actual\s*16\s*km/i);
    expect(text, 'latest actual week 3 is 0 km').toMatch(/actual\s*0\s*km/i);
    expect(text).toMatch(/planned/i);
    expect(text).toMatch(/actual/i);

    expect(text).toMatch(/long[- ]?run/i);
    // Long-run progress: planned vs actual longest run per week (week 3 has no actual run).
    expect(seriesValues('plannedLong'), 'planned longest run per week').toEqual([8, 12, 10]);
    expect(seriesValues('actualLong'), 'actual longest run per week').toEqual([8, 5]);
    expect(text, 'long-run planned/actual series labels').toMatch(/planned/i);
    expect(text).toMatch(/actual/i);
    expect(seed.adapter.writes).toHaveLength(0);
  });
});

describe('AC-F04-5 — easy-pace trend uses the derived easy range', () => {
  it('plots only the activities inside the derived easy range and excludes a faster run', async () => {
    installFetch();
    const seed = seedCoreOwner({ targets: false });
    renderAppAt('/trends', seed.services);
    await waitForCondition(
      () => mainEl().querySelectorAll('[role="tab"]').length >= 3 && !/loading/i.test(mainText()),
      'Trends did not mount',
    );
    selectTrendsTab('Fitness');

    const easy1 = formatPace(seed.easyPace1);
    const easy2 = formatPace(seed.easyPace2);
    await waitForCondition(
      () => mainText().includes(easy1) && mainText().includes(easy2),
      'the easy-pace trend values did not appear',
    );

    const text = mainText();
    expect(text).toMatch(/easy/i);
    expect(text).toMatch(/pace/i);
    expect(text, 'first easy run pace').toContain(easy1);
    expect(text, 'second easy run pace').toContain(easy2);
    expect(
      text,
      `the faster ${formatPace(seed.fastPace)} run is outside the derived easy range`,
    ).not.toContain(formatPace(seed.fastPace));
    expect(seed.adapter.writes).toHaveLength(0);
  });
});

describe('AC-F04-5 — VDOT history and the readiness card', () => {
  it('shows every stored result’s VDOT from the fitness package rounded to one decimal', async () => {
    installFetch();
    const seed = seedCoreOwner();
    const vdots = PROFILE_RESULTS.map((result) => vdotFromResult(result.distance_m, result.time_s));
    expect(new Set(vdots.map((vdot) => formatNumber(vdot, 1))).size).toBeGreaterThan(1);

    renderAppAt('/trends', seed.services);
    await waitForCondition(
      () => mainEl().querySelectorAll('[role="tab"]').length >= 3 && !/loading/i.test(mainText()),
      'Trends did not mount',
    );
    selectTrendsTab('Fitness');
    await waitForCondition(
      () => /vdot/i.test(mainText()) && seriesPoints('vdot').length > 0,
      'the VDOT history chart did not load',
    );

    const text = mainText();
    expect(text).toMatch(/vdot/i);
    const plotted = seriesPoints('vdot');
    expect(plotted, 'one VDOT point per stored result').toHaveLength(PROFILE_RESULTS.length);
    expect(plotted.map((point) => point.date)).toEqual(
      PROFILE_RESULTS.map((result) => result.date).sort(),
    );
    const plottedValues = plotted.map((point) => formatNumber(point.value, 1));
    for (const vdot of vdots) {
      expect(plottedValues, `plotted VDOT ${formatNumber(vdot, 1)}`).toContain(
        formatNumber(vdot, 1),
      );
    }
    const latest = [...plotted]
      .sort((left, right) => (left.date === right.date ? 0 : left.date < right.date ? -1 : 1))
      .at(-1);
    expect(text, 'the latest VDOT shown as words').toContain(
      formatNumber(latest?.value ?? Number.NaN, 1),
    );
    expect(seed.adapter.writes).toHaveLength(0);
  });

  it('shows the computeReadiness status and every reason word for the same context', async () => {
    installFetch();
    const seed = seedCoreOwner();
    const painReview = makePainRunReview(3_001, '2026-12-13', [PAIN_KNEE_LEFT_5], {
      feltStrength: 3,
      rpe: 7,
    });
    seed.adapter.seed('runReviews', painReview);

    const oracle = oracleReadiness({
      profile: seed.profile,
      goal: seed.goal,
      plan: seed.plan,
      activities: seed.activities,
      runReviews: [painReview],
      now: NOW,
    });
    expect(oracle.status, 'QA fixture problem: a recent pain review must be red').toBe('red');
    expect(oracle.reasons.length).toBeGreaterThan(0);

    renderAppAt('/trends', seed.services);
    await waitForCondition(
      () => mainEl().querySelectorAll('[role="tab"]').length >= 3 && !/loading/i.test(mainText()),
      'Trends did not mount',
    );
    selectTrendsTab('Recovery');
    const statusPattern = new RegExp(`\\b${oracle.status}\\b`, 'i');
    await waitForCondition(
      () =>
        /readiness/i.test(mainText()) &&
        statusPattern.test(mainText()) &&
        !/loading/i.test(mainText()),
      'the readiness card did not show the oracle status',
    );

    const text = mainText();
    expect(statusPattern.test(text), `readiness status ${oracle.status}`).toBe(true);
    for (const reason of oracle.reasons) {
      expect(
        reasonShown(text, reason),
        `the readiness reason ${reason.code} must be visible as words`,
      ).toBe(true);
    }
    expect(seed.adapter.writes).toHaveLength(0);
  });
});
