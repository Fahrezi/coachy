/**
 * Phase 04 F04 QA acceptance — fail-closed input validation (AC-F04-10,
 * REQ-F04-1).
 *
 * Written from the feature card before reading the implementation: every invalid
 * input fails closed with a `RangeError` naming the argument and the received
 * value — never a `TypeError` (the checker uses `typeof` before interpolating,
 * `B-03-06`) — for the template shape, `now`, `raceDate`, `currentVdot > 0`
 * finite, `time_s`, `distance_m`, `avgWeeklyKm4w >= 0` and
 * `longestRecentRunKm >= 0`.
 */
import { describe, expect, it } from 'vitest';

import type { VdotInfo } from '../../../packages/planner/src/generate-plan';

import {
  OWNER_GOAL,
  OWNER_NOW,
  OWNER_PROFILE,
  OWNER_STALE,
  fullTemplate,
  generate,
  generateRaw,
} from './helpers';

/** Run `run` and return the thrown error (a missing throw is a test failure). */
function thrown(run: () => unknown): Error {
  try {
    run();
  } catch (error) {
    return error as Error;
  }
  throw new Error('expected generatePlan to throw, but it returned a plan');
}

const HOSTILE_VALUES: ReadonlyArray<readonly [string, unknown]> = [
  ['null', null],
  ['undefined', undefined],
  ['a string', 'nope'],
  ['a number', 42],
  ['a Symbol', Symbol('hostile')],
  ['a bigint', 10n],
  ['a function', () => 1],
];

describe('AC-F04-10 — the template shape fails closed with a RangeError', () => {
  it.each(HOSTILE_VALUES)('rejects a template that is %s', (_label, value) => {
    const error = thrown(() =>
      generateRaw(value, OWNER_PROFILE, OWNER_GOAL, OWNER_STALE, OWNER_NOW),
    );
    expect(error).toBeInstanceOf(RangeError);
    expect(error.message).toMatch(/template/i);
    expect(error.message).not.toMatch(/Cannot read|is not a function|undefined is not/);
  });

  it('rejects an empty object and a template missing required fields', () => {
    for (const value of [{}, { id: 'x' }, { ...fullTemplate(), weeks: undefined }]) {
      const error = thrown(() =>
        generateRaw(value, OWNER_PROFILE, OWNER_GOAL, OWNER_STALE, OWNER_NOW),
      );
      expect(error).toBeInstanceOf(RangeError);
      expect(error.message).toMatch(/template/i);
    }
  });
});

describe('AC-F04-10 — now, raceDate, currentVdot, time_s, distance_m and the profile km fail closed', () => {
  it.each([
    ['an empty string', ''],
    ['a non-date string', 'soon'],
    ['month 13', '2026-13-01'],
    ['30 February', '2026-02-30'],
    ['a single-digit month', '2026-1-01'],
    ['a timestamp', '2026-11-23T00:00:00.000Z'],
    ['a number', 20_261_123],
    ['null', null],
    ['a Symbol', Symbol('now')],
  ])('rejects now = %s', (_label, value) => {
    const error = thrown(() =>
      generateRaw(fullTemplate(), OWNER_PROFILE, OWNER_GOAL, OWNER_STALE, value),
    );
    expect(error).toBeInstanceOf(RangeError);
    expect(error.message).toMatch(/now/i);
  });

  it.each([
    ['an empty string', ''],
    ['month 13', '2027-13-01'],
    ['a non-date string', 'race-day'],
    ['null', null],
    ['a Symbol', Symbol('raceDate')],
  ])('rejects raceDate = %s', (_label, value) => {
    const error = thrown(() =>
      generate({ goal: { ...OWNER_GOAL, raceDate: value as unknown as string } }),
    );
    expect(error).toBeInstanceOf(RangeError);
    expect(error.message).toMatch(/raceDate/i);
  });

  it.each([
    ['0', 0],
    ['-1', -1],
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
    ['-Infinity', Number.NEGATIVE_INFINITY],
    ['a numeric string', '29.7'],
    ['null', null],
    ['a Symbol', Symbol('vdot')],
  ])('rejects currentVdot = %s', (_label, value) => {
    const error = thrown(() =>
      generate({ vdotInfo: { ...OWNER_STALE, currentVdot: value as unknown as number } }),
    );
    expect(error).toBeInstanceOf(RangeError);
    expect(error.message).toMatch(/currentVdot/i);
  });

  it.each([
    ['0', 0],
    ['-1', -1],
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
  ])('rejects time_s = %s', (_label, value) => {
    const error = thrown(() => generate({ goal: { ...OWNER_GOAL, time_s: value } }));
    expect(error).toBeInstanceOf(RangeError);
    expect(error.message).toMatch(/time_s/i);
  });

  it.each([
    ['0', 0],
    ['-1', -1],
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
  ])('rejects distance_m = %s', (_label, value) => {
    const error = thrown(() => generate({ goal: { ...OWNER_GOAL, distance_m: value } }));
    expect(error).toBeInstanceOf(RangeError);
    expect(error.message).toMatch(/distance_m/i);
  });

  it.each([
    ['-1', -1],
    ['-0.5', -0.5],
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
  ])('rejects avgWeeklyKm4w = %s', (_label, value) => {
    const error = thrown(() => generate({ profile: { ...OWNER_PROFILE, avgWeeklyKm4w: value } }));
    expect(error).toBeInstanceOf(RangeError);
    expect(error.message).toMatch(/avgWeeklyKm4w/i);
  });

  it.each([
    ['-1', -1],
    ['-0.1', -0.1],
    ['NaN', Number.NaN],
    ['Infinity', Number.POSITIVE_INFINITY],
  ])('rejects longestRecentRunKm = %s', (_label, value) => {
    const error = thrown(() =>
      generate({ profile: { ...OWNER_PROFILE, longestRecentRunKm: value } }),
    );
    expect(error).toBeInstanceOf(RangeError);
    expect(error.message).toMatch(/longestRecentRunKm/i);
  });

  it('rejects a confidence outside measured|stale', () => {
    const error = thrown(() =>
      generate({ vdotInfo: { ...OWNER_STALE, confidence: 'guessed' as VdotInfo['confidence'] } }),
    );
    expect(error).toBeInstanceOf(RangeError);
    expect(error.message).toMatch(/confidence/i);
  });
});

describe('AC-F04-10 — non-object casts fail closed with a RangeError, never a TypeError', () => {
  it.each(HOSTILE_VALUES)('rejects a profile that is %s', (_label, value) => {
    const error = thrown(() =>
      generateRaw(fullTemplate(), value, OWNER_GOAL, OWNER_STALE, OWNER_NOW),
    );
    expect(error).toBeInstanceOf(RangeError);
    expect(error.message).toMatch(/profile/i);
    expect(typeof error.message).toBe('string');
  });

  it.each(HOSTILE_VALUES)('rejects a goal that is %s', (_label, value) => {
    const error = thrown(() =>
      generateRaw(fullTemplate(), OWNER_PROFILE, value, OWNER_STALE, OWNER_NOW),
    );
    expect(error).toBeInstanceOf(RangeError);
    expect(error.message).toMatch(/goal/i);
  });

  it.each(HOSTILE_VALUES)('rejects a vdotInfo that is %s', (_label, value) => {
    const error = thrown(() =>
      generateRaw(fullTemplate(), OWNER_PROFILE, OWNER_GOAL, value, OWNER_NOW),
    );
    expect(error).toBeInstanceOf(RangeError);
    expect(error.message).toMatch(/vdotInfo|currentVdot/i);
  });

  it('names the received Symbol value without a TypeError', () => {
    const error = thrown(() =>
      generateRaw(
        fullTemplate(),
        OWNER_PROFILE,
        OWNER_GOAL,
        { currentVdot: Symbol('v') },
        OWNER_NOW,
      ),
    );
    expect(error).toBeInstanceOf(RangeError);
    expect(error.message).toMatch(/currentVdot/i);
    expect(error.name).toBe('RangeError');
  });
});

describe('REQ-F04-1 — the valid boundaries are accepted', () => {
  it('accepts zero profile distances and a one-week plan', () => {
    const result = generate({
      profile: {
        longestRecentRunKm: 0,
        avgWeeklyKm4w: 0,
        runsPerWeek: 2,
        runDays: ['sat', 'sun'],
        strengthDays: [],
      },
      now: '2027-06-14',
    });
    expect(result.plan.weeks).toHaveLength(1);
  });

  it('accepts a low VDOT and a slow goal (still inside the pace bounds)', () => {
    const result = generate({
      vdotInfo: { currentVdot: 12, confidence: 'measured' },
      // 150 000 s over 42.195 km is 3 555 s/km: slow, but inside [1, 3600].
      goal: { ...OWNER_GOAL, time_s: 150_000 },
    });
    expect(result.plan.templateId.length).toBeGreaterThan(0);
    expect(result.plan.weeks).toHaveLength(30);
  });

  it('does not mutate the profile run-day arrays', () => {
    const runDays = ['sat', 'sun'];
    const strengthDays = ['mon', 'wed', 'thu'];
    const profile = { ...OWNER_PROFILE, runDays, strengthDays };
    const template = fullTemplate();

    generate({ profile, template, now: OWNER_NOW });

    expect(runDays).toEqual(['sat', 'sun']);
    expect(strengthDays).toEqual(['mon', 'wed', 'thu']);
  });
});
