/**
 * Phase 11 F01 — determinism and purity-at-runtime acceptance (AC-F01-2,
 * AC-F01-5; REQ-F01-3, REQ-F01-8; DR-130, DR-131 B, DR-133 C).
 *
 * Same `{ seed, startDate, weeks }` -> deep-equal `DemoData` on every call and
 * in every call order; a different seed -> different records and different ids;
 * ids are canonical ULIDs, unique inside the dataset and stable per seed; the
 * generator reads no clock and no `Math.random`, never mutates its input and
 * returns fresh objects on every call.
 */
import { describe, expect, it } from 'vitest';

import { generateDemoData, isUlid } from '@coach/shared';
import type { DemoData } from '@coach/shared';

import {
  OTHER_MONDAY,
  OTHER_SEED,
  SEED,
  START_DATE,
  reviewDataset,
  twoYearDataset,
} from './f01-fixtures';

function snapshot(data: DemoData): string {
  return JSON.stringify(data);
}

function allIdsOf(data: DemoData): string[] {
  const ids: string[] = [
    data.profile.id,
    data.goal.id,
    data.settings.id,
    data.plan.id,
    ...data.activities.map((record) => record.id),
    ...data.strengthSessions.map((record) => record.id),
    ...data.runReviews.map((record) => record.id),
    ...data.strengthReviews.map((record) => record.id),
    ...data.followUps.map((record) => record.id),
    ...data.weeklyReviews.map((record) => record.id),
    ...data.plan.weeks.flatMap((week) => week.sessions.map((session) => session.id)),
  ];
  return ids;
}

describe('REQ-F01-3 — same input yields the same dataset', () => {
  it('returns deep-equal data on repeated calls and fresh objects on each call', () => {
    const input = Object.freeze({ seed: SEED, startDate: START_DATE, weeks: 12 as const });
    const first = generateDemoData(input);
    const second = generateDemoData(input);

    expect(snapshot(first)).toBe(snapshot(second));
    expect(second).toEqual(first);
    expect(second).not.toBe(first);
    expect(second.activities).not.toBe(first.activities);
    expect(second.plan.weeks[0]).not.toBe(first.plan.weeks[0]);
    expect(second.runReviews[0]).not.toBe(first.runReviews[0]);

    // A frozen input works and the input object is never mutated.
    expect(input).toEqual({ seed: SEED, startDate: START_DATE, weeks: 12 });
    expect(snapshot(reviewDataset())).toBe(snapshot(first));
  });

  it('is unaffected by call order and honours the start date', () => {
    const baseline = snapshot(reviewDataset());

    const other = generateDemoData({ seed: OTHER_SEED, startDate: START_DATE, weeks: 12 });
    expect(snapshot(other)).not.toBe(baseline);

    const shifted = generateDemoData({ seed: SEED, startDate: OTHER_MONDAY, weeks: 12 });
    expect(snapshot(shifted)).not.toBe(baseline);
    expect(shifted.plan.weeks[0].startDate).toBe(OTHER_MONDAY);

    expect(snapshot(generateDemoData({ seed: SEED, startDate: START_DATE, weeks: 12 }))).toBe(
      baseline,
    );
  });

  it('changes records and ids when the seed changes', () => {
    const base = reviewDataset();
    const other = generateDemoData({ seed: OTHER_SEED, startDate: START_DATE, weeks: 12 });

    expect(snapshot(other)).not.toBe(snapshot(base));

    const baseIds = allIdsOf(base).sort();
    const otherIds = allIdsOf(other).sort();
    expect(otherIds).not.toEqual(baseIds);
  });
});

describe('REQ-F01-8 — deterministic ULIDs', () => {
  it('mints canonical, unique ULIDs that are identical for the same seed and input', () => {
    const data = reviewDataset();
    const ids = allIdsOf(data);

    expect(ids.length).toBeGreaterThan(50);
    for (const id of ids) {
      expect(isUlid(id), `not a canonical ULID: ${id}`).toBe(true);
    }
    expect(new Set(ids).size).toBe(ids.length);

    // Rerun equality (fresh call, same seed) and distinctness across seeds.
    const again = generateDemoData({ seed: SEED, startDate: START_DATE, weeks: 12 });
    expect(allIdsOf(again)).toEqual(ids);

    const other = generateDemoData({ seed: OTHER_SEED, startDate: START_DATE, weeks: 12 });
    const otherIds = allIdsOf(other);
    expect(otherIds.some((id) => ids.includes(id))).toBe(false);
  });
});

describe('REQ-F01-2/REQ-F01-3 — no clock and no unseeded randomness at runtime', () => {
  it('produces the identical dataset when Date.now and Math.random are throwing stubs', () => {
    const baseline = snapshot(reviewDataset());
    const originalDateNow = Date.now;
    const originalRandom = Math.random;
    let produced = '';

    Date.now = () => {
      throw new Error('Date.now must not be called by the demo generator');
    };
    Math.random = () => {
      throw new Error('Math.random must not be called by the demo generator');
    };
    try {
      produced = snapshot(generateDemoData({ seed: SEED, startDate: START_DATE, weeks: 12 }));
    } finally {
      Date.now = originalDateNow;
      Math.random = originalRandom;
    }

    expect(produced).toBe(baseline);
  });

  it('is deterministic for the 104-week dataset and never mutates its input', () => {
    const input = Object.freeze({ seed: SEED, startDate: START_DATE, weeks: 104 as const });
    const first = generateDemoData(input);
    const second = generateDemoData(input);

    expect(snapshot(first)).toBe(snapshot(second));
    expect(first.plan.weeks).toHaveLength(104);
    expect(input).toEqual({ seed: SEED, startDate: START_DATE, weeks: 104 });
    expect(snapshot(twoYearDataset())).toBe(snapshot(first));
    expect(snapshot(twoYearDataset())).not.toBe(snapshot(reviewDataset()));
  });
});
