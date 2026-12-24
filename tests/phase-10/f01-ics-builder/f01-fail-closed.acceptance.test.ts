/**
 * Phase 10 F01 — fail-closed validation acceptance (AC-F01-9; REQ-F01-10;
 * DR-122 item 9).
 *
 * Invalid input throws `RangeError` naming the offending argument — never a
 * `TypeError`, never a silent clamp: an invalid `timeZone`, a malformed `HH:MM`,
 * an invalid `now`, empty `weeks`, a zero-session week, a missing phase entry,
 * duplicate session ids, a non-finite/negative distance or a non-positive pace.
 * Valid boundary values are accepted in the same suite, so the guards cannot be
 * satisfied by rejecting everything.
 *
 * "ISO-8601 instant" is read as a zoned instant: a bare local date or a local
 * date-time without an offset is rejected (recorded reading in f01-fixtures.ts).
 */
import { describe, expect, it } from 'vitest';

import { buildPlanIcs } from '@coach/planner';
import type { PlanIcsInput } from '@coach/planner';
import type { Plan, PlanWeek } from '@coach/shared';

import {
  BOUNDARY_TIMES,
  DEFAULT_TIMES,
  clone,
  inputFor,
  makeBoundaryPlan,
  makeMainPlan,
} from './f01-fixtures';
import { eventsOf, parseCalendar, rawValue } from './f01-ical';

const plan = makeMainPlan();
const input = inputFor(plan);

function caught(run: () => unknown): unknown {
  try {
    run();
  } catch (error) {
    return error;
  }
  throw new Error('expected the call to throw');
}

function expectRangeError(run: () => unknown, named: RegExp): void {
  const error = caught(run);
  expect(error).toBeInstanceOf(RangeError);
  expect(error).not.toBeInstanceOf(TypeError);
  expect((error as Error).message).toMatch(named);
}

function expectRangeErrorOnly(run: () => unknown): void {
  const error = caught(run);
  expect(error).toBeInstanceOf(RangeError);
  expect(error).not.toBeInstanceOf(TypeError);
}

function jcalOfBasicUtc(basic: string): string {
  return (
    `${basic.slice(0, 4)}-${basic.slice(4, 6)}-${basic.slice(6, 8)}` +
    `T${basic.slice(9, 11)}:${basic.slice(11, 13)}:${basic.slice(13, 15)}Z`
  );
}

describe('REQ-F01-10 — timeZone, HH:MM and now are validated', () => {
  it('throws RangeError naming timeZone for every zone Intl rejects', () => {
    for (const timeZone of ['Not/AZone', 'Asia/Atlantis', '', '   ', 'Etc/Unknown', 'GMT+99']) {
      expectRangeError(() => buildPlanIcs({ ...input, timeZone }), /timeZone/i);
    }
    // A valid zone is accepted (the guards cannot be satisfied by rejecting everything).
    expect(() => buildPlanIcs({ ...input, timeZone: 'UTC' })).not.toThrow();
  });

  it('throws RangeError naming defaultSessionTimes for a malformed HH:MM', () => {
    const invalid = [
      '5:30',
      '24:00',
      '12:60',
      'ab:cd',
      '',
      '05:30:00',
      ' 05:30',
      '-1:00',
      '0530',
      '05.30',
    ];
    for (const slot of ['quality', 'long', 'strength'] as const) {
      for (const value of invalid) {
        const defaultSessionTimes = { ...DEFAULT_TIMES, [slot]: value };
        expectRangeError(
          () => buildPlanIcs({ ...input, defaultSessionTimes }),
          new RegExp(`defaultSessionTimes|${slot}`, 'i'),
        );
      }
    }
    // 00:00 and 23:59 are valid values, not clamps.
    expect(() => buildPlanIcs({ ...input, defaultSessionTimes: BOUNDARY_TIMES })).not.toThrow();
  });

  it('throws RangeError naming now for a value that is not an ISO-8601 instant', () => {
    const invalid = [
      '',
      'not-a-date',
      '2026-12-24',
      '2026-12-24T08:00:00',
      '24/12/2026',
      '2026-13-01T00:00:00Z',
      '2026-12-24T25:00:00Z',
    ];
    for (const now of invalid) {
      expectRangeError(() => buildPlanIcs({ ...input, now }), /now/i);
    }

    // Zoned instants are accepted and land on the UTC DTSTAMP they name.
    const valid: readonly (readonly [string, string])[] = [
      ['2026-12-24T08:00:00.000Z', '20261224T080000Z'],
      ['2026-12-24T14:16:13+07:00', '20261224T071613Z'],
      ['2026-12-24T14:16:13-05:00', '20261224T191613Z'],
    ];
    for (const [now, basic] of valid) {
      const built = buildPlanIcs({ ...input, now });
      const first = eventsOf(parseCalendar(built.content))[0];
      expect(rawValue(first, 'dtstamp')).toBe(jcalOfBasicUtc(basic));
    }
  });
});

describe('REQ-F01-10 — weeks, sessions and the phase entry are validated', () => {
  it('throws RangeError for empty weeks, a zero-session week and a missing phase entry', () => {
    expectRangeError(() => buildPlanIcs({ ...input, plan: { ...plan, weeks: [] } }), /weeks/i);

    const zeroWeek = { ...plan, weeks: [{ ...plan.weeks[0], sessions: [] }, plan.weeks[1]] };
    expectRangeError(
      () => buildPlanIcs({ ...input, plan: zeroWeek as unknown as Plan }),
      /session|week/i,
    );

    for (const phase of ['', undefined]) {
      const week = { ...plan.weeks[0], phase } as unknown as PlanWeek;
      expectRangeError(
        () => buildPlanIcs({ ...input, plan: { ...plan, weeks: [week, plan.weeks[1]] } }),
        /phase/i,
      );
    }

    // A session whose weekNo has no plan.weeks entry has no phase to name.
    const orphanWeek = {
      ...plan.weeks[1],
      sessions: [{ ...plan.weeks[1].sessions[0], weekNo: 9 }],
    };
    expectRangeError(
      () =>
        buildPlanIcs({
          ...input,
          plan: { ...plan, weeks: [plan.weeks[0], orphanWeek as unknown as PlanWeek] },
        }),
      /phase|week/i,
    );
  });

  it('throws RangeError for duplicate session ids inside a week or across weeks', () => {
    const sameWeek = clone(plan);
    const firstId = sameWeek.weeks[0].sessions[0].id;
    sameWeek.weeks[0].sessions[1].id = firstId;
    expectRangeError(() => buildPlanIcs({ ...input, plan: sameWeek }), /id|duplicate/i);

    const acrossWeeks = clone(plan);
    acrossWeeks.weeks[1].sessions[0].id = acrossWeeks.weeks[0].sessions[2].id;
    expectRangeError(() => buildPlanIcs({ ...input, plan: acrossWeeks }), /id|duplicate/i);

    // The untouched plan is still accepted.
    expect(() => buildPlanIcs(input)).not.toThrow();
  });
});

describe('REQ-F01-10 — distances and paces are validated', () => {
  it('throws RangeError for a non-finite/negative distance and a non-positive/non-finite pace', () => {
    for (const plannedDistanceM of [Number.NaN, Number.POSITIVE_INFINITY, -Infinity, -1, -0.5]) {
      const bad = clone(plan);
      bad.weeks[0].sessions[0].plannedDistanceM = plannedDistanceM;
      expectRangeError(() => buildPlanIcs({ ...input, plan: bad }), /plannedDistanceM|distance/i);
    }
    for (const paceSecPerKm of [0, -1, Number.NaN, Number.POSITIVE_INFINITY, -Infinity]) {
      const bad = clone(plan);
      bad.weeks[0].sessions[0].targets = [{ label: 'threshold', paceSecPerKm }];
      expectRangeError(() => buildPlanIcs({ ...input, plan: bad }), /pace/i);
    }

    // Valid boundaries still pass: 0 m and 200 000 m, and a null pace is skipped.
    expect(() => buildPlanIcs(inputFor(makeBoundaryPlan()))).not.toThrow();
    const nullPace = clone(plan);
    nullPace.weeks[0].sessions[0].targets = [{ label: 'threshold', paceSecPerKm: null }];
    expect(() => buildPlanIcs({ ...input, plan: nullPace })).not.toThrow();
  });
});

describe('REQ-F01-10 — undefined and null input never surfaces as a TypeError', () => {
  it('rejects undefined, null and missing arguments with RangeError', () => {
    const bare = makeMainPlan();
    const cases: unknown[] = [
      undefined,
      null,
      {},
      { ...input, plan: undefined },
      { ...input, timeZone: undefined },
      { ...input, defaultSessionTimes: undefined },
      { ...input, now: undefined },
      { ...input, defaultSessionTimes: { quality: '05:30', long: '05:00' } },
      { ...input, plan: { ...bare, weeks: undefined } },
    ];

    for (const value of cases) {
      expectRangeErrorOnly(() => buildPlanIcs(value as PlanIcsInput));
    }
    expect(() => buildPlanIcs(input)).not.toThrow();
  });
});
