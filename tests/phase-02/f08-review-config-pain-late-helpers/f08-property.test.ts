/**
 * F08 — Seeded property tests (REQ-F08-2, REQ-F08-3, REQ-F08-4).
 *
 * Deterministic: fixed seeds (`mulberry32`), no clock, no network, synthetic
 * data only. Coverage per the phase plan's seeded property-test convention:
 *
 *   - 10,000 seeded pain entry lists agree with the §2.2 oracle and never throw;
 *   - 10,000 seeded `isLateReview` inputs agree with the strict `> 12` oracle;
 *   - 10,000 seeded instant pairs agree with the late-hours rounding/clamping
 *     oracle (both `toFixed` and `Math.round` roundings accepted, no tie-break
 *     pinned) and never return a negative or over-precise number;
 *   - 10,000 seeded compositions `isLateReview(computeLateByHours(s, r))` agree
 *     with the composed oracle.
 */
import { describe, expect, it } from 'vitest';

import * as lateModule from '../../../packages/shared/src/review/late';
import * as painModule from '../../../packages/shared/src/review/pain';
import {
  HOUR_MS,
  SPEC_LATE_AFTER_HOURS,
  SPEC_PAIN_EFFECTS,
  expectedIsLateReview,
  expectedPainLevel,
  isoOf,
  lateRoundingCandidates,
  mulberry32,
  pick,
  randomInt,
} from './f08-fixtures';
import type { PainEntrySample, PainLevelName } from './f08-fixtures';

const SEVERITIES: readonly number[] = [
  Number.NaN,
  Number.NEGATIVE_INFINITY,
  -5,
  0,
  1,
  2,
  3,
  3.5,
  4,
  4.5,
  5,
  7,
  10,
  Number.POSITIVE_INFINITY,
];

const CHARACTERS: readonly (string | null | undefined)[] = [
  'ache',
  'sharp',
  'burning',
  'tightness',
  'stiffness',
  'other',
  'stabbing',
  '',
  null,
  undefined,
];

const EFFECTS: readonly string[] = [...SPEC_PAIN_EFFECTS, 'ignored', ''];

const AREAS: readonly string[] = [
  'foot_arch',
  'heel',
  'ankle',
  'achilles',
  'calf',
  'shin',
  'knee',
  'quad',
  'hamstring',
  'hip_glute',
  'groin',
  'lower_back',
  'other',
];

function seededEntry(next: () => number): PainEntrySample {
  const entry: PainEntrySample = {
    severity: pick(next, SEVERITIES),
    character: pick(next, CHARACTERS),
    effect: pick(next, EFFECTS),
  };
  if (randomInt(next, 0, 1) === 0) {
    entry.area = pick(next, AREAS);
    entry.side = pick(next, ['left', 'right', 'both']);
    entry.when = pick(next, ['before', 'during', 'after', 'next_morning']);
    entry.painLabel = pick(next, ['none', 'niggle', 'pain']);
  }
  return entry;
}

const LEVELS: readonly PainLevelName[] = ['none', 'niggle', 'pain'];

describe('F08 seeded property tests', () => {
  it('10,000 seeded pain entry lists agree with the §2.2 oracle and never throw', () => {
    const next = mulberry32(0x00f08001);

    for (let index = 0; index < 10_000; index += 1) {
      const count = randomInt(next, 0, 3);
      const entries: PainEntrySample[] = [];
      for (let position = 0; position < count; position += 1) {
        entries.push(seededEntry(next));
      }

      const expected = expectedPainLevel(entries);
      expect(LEVELS).toContain(expected);

      let actual: PainLevelName | undefined;
      expect(
        () => {
          actual = painModule.derivePainLevel(entries);
        },
        `derivePainLevel(${JSON.stringify(entries)}) threw`,
      ).not.toThrow();
      expect(actual, `derivePainLevel(${JSON.stringify(entries)})`).toBe(expected);
    }
  });

  it('10,000 seeded isLateReview inputs agree with the strict > 12 oracle', () => {
    const next = mulberry32(0x00f08002);
    const pool: readonly number[] = [
      Number.NaN,
      Number.NEGATIVE_INFINITY,
      Number.POSITIVE_INFINITY,
      -12,
      -1,
      0,
      11.99,
      11.999,
      12,
      12.001,
      12.01,
      12.5,
      13,
      168,
      720,
    ];

    for (let index = 0; index < 10_000; index += 1) {
      const mode = randomInt(next, 0, 3);
      let value: number;
      if (mode === 0) {
        value = pick(next, pool);
      } else if (mode === 1) {
        value = randomInt(next, -200, 400) / 100;
      } else if (mode === 2) {
        value = randomInt(next, 0, 1200) / 100;
      } else {
        value = randomInt(next, -50, 50);
      }

      const expected = expectedIsLateReview(value, SPEC_LATE_AFTER_HOURS);
      let actual: unknown;
      expect(() => {
        actual = lateModule.isLateReview(value);
      }, `isLateReview(${value}) threw`).not.toThrow();
      expect(typeof actual, `isLateReview(${value})`).toBe('boolean');
      expect(actual, `isLateReview(${value})`).toBe(expected);
    }
  });

  it('10,000 seeded instant pairs agree with the late-hours rounding/clamping oracle', () => {
    const next = mulberry32(0x00f08003);
    const base = Date.UTC(2026, 0, 1, 0, 0, 0, 0);

    for (let index = 0; index < 10_000; index += 1) {
      const sessionEndMs = base + randomInt(next, -1000, 1000) * 86_400_000;
      const mode = randomInt(next, 0, 3);
      let deltaMs: number;
      if (mode === 0) {
        deltaMs = randomInt(next, -10 * 24 * 3600, -1) * 1000;
      } else if (mode === 1) {
        deltaMs = randomInt(next, 0, 60 * 24 * 3600) * 1000;
      } else if (mode === 2) {
        deltaMs = randomInt(next, 0, 60 * 24 * 60) * 60_000;
      } else {
        deltaMs = randomInt(next, -5_000, 5_000);
      }
      const reviewedAtMs = sessionEndMs + deltaMs;

      const candidates = lateRoundingCandidates(deltaMs);
      const fromIso = lateModule.computeLateByHours(isoOf(sessionEndMs), isoOf(reviewedAtMs));
      const fromDate = lateModule.computeLateByHours(
        new Date(sessionEndMs),
        new Date(reviewedAtMs),
      );

      expect(candidates, `delta ${deltaMs} ms`).toContain(fromIso);
      expect(fromDate, `Date form, delta ${deltaMs} ms`).toBe(fromIso);
      expect(fromIso, `delta ${deltaMs} ms must be non-negative`).toBeGreaterThanOrEqual(0);
      expect(Number(fromIso.toFixed(2)), `delta ${deltaMs} ms precision`).toBe(fromIso);
      if (deltaMs <= 0) {
        expect(fromIso, `delta ${deltaMs} ms must clamp to 0`).toBe(0);
      }
    }
  });

  it('10,000 seeded compositions isLateReview(computeLateByHours) agree with the composed oracle', () => {
    const next = mulberry32(0x00f08004);
    const sessionEndMs = Date.UTC(2026, 11, 6, 5, 30, 0, 0);
    // 0.01 h steps: every generated difference lands exactly on a 2-decimal
    // hour value, so the "rounded to 2 decimals" answer is unambiguous (no
    // half-cent tie-break is pinned).
    const HUNDREDTH_HOUR_MS = 36_000;

    for (let index = 0; index < 10_000; index += 1) {
      const k = randomInt(next, -36 * 3600, 36 * 3600); // ±36 h in hundredths
      const deltaMs = k * HUNDREDTH_HOUR_MS;
      const reviewedAtMs = sessionEndMs + deltaMs;

      const lateByHours = lateModule.computeLateByHours(isoOf(sessionEndMs), isoOf(reviewedAtMs));
      const actual = lateModule.isLateReview(lateByHours);

      const expectedHours = k <= 0 ? 0 : Number((k / 100).toFixed(2));
      const expected = expectedHours > SPEC_LATE_AFTER_HOURS;

      expect(lateByHours, `k ${k}`).toBe(expectedHours);
      expect(actual, `k ${k} (${lateByHours} h)`).toBe(expected);
    }

    // The composed threshold edge, stated explicitly.
    const exactlyTwelve = lateModule.computeLateByHours(
      isoOf(sessionEndMs),
      isoOf(sessionEndMs + 12 * HOUR_MS),
    );
    expect(exactlyTwelve).toBe(12);
    expect(lateModule.isLateReview(exactlyTwelve)).toBe(false);
    const thirteen = lateModule.computeLateByHours(
      isoOf(sessionEndMs),
      isoOf(sessionEndMs + 13 * HOUR_MS),
    );
    expect(thirteen).toBe(13);
    expect(lateModule.isLateReview(thirteen)).toBe(true);
  });
});
