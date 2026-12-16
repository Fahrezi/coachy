import { describe, expect, it } from 'vitest';

import * as barrel from '../index';
import { recordBaseShape } from '../records';
import { type Activity, type ActivityLap, activityLapSchema, activitySchema } from './activity';

const ENVELOPE = {
  id: '01ARZ3NDEKTSV4RRFFQ69G5FAV',
  schemaVersion: 1,
  createdAt: '2026-12-06T08:00:00.000Z',
  updatedAt: '2026-12-06T08:00:00.000Z',
  deletedAt: null,
} as const;

const PLANNED_SESSION_ID = '01ARZ3NDEKTSV4RRFFQ69G5FAW';
const FILE_SHA256 = 'a'.repeat(64);

/** A manual entry with every optional metric left empty (AC-F04-1). */
const MANUAL_ACTIVITY: Activity = {
  ...ENVELOPE,
  source: 'manual',
  startTime: '2026-12-06T05:30:00.000Z',
  localDate: '2026-12-06',
  distanceM: 8000,
  movingTimeS: 2400,
  avgHr: null,
  maxHr: null,
  cadence: null,
  elevationGainM: null,
  rpe: null,
  painFlag: false,
  note: null,
  plannedSessionId: null,
  fileSha256: null,
  laps: [],
};

const LAP_ONE: ActivityLap = {
  index: 1,
  distanceM: 1000,
  durationS: 300,
  avgHr: 148,
};

const LAPS: ActivityLap[] = [
  LAP_ONE,
  { index: 2, distanceM: 1000, durationS: 296, avgHr: 155 },
  { index: 3, distanceM: 1200, durationS: 372, avgHr: null },
];

/** A file import with three laps and every metric set (AC-F04-1). */
const IMPORTED_ACTIVITY: Activity = {
  ...ENVELOPE,
  id: '01ARZ3NDEKTSV4RRFFQ69G5FAX',
  source: 'fit',
  startTime: '2026-12-06T05:30:00Z',
  localDate: '2026-12-06',
  distanceM: 42_195.5,
  movingTimeS: 12_600,
  elapsedTimeS: 12_900,
  avgHr: 152,
  maxHr: 178,
  cadence: 182,
  elevationGainM: 312,
  rpe: 7,
  painFlag: true,
  note: 'Felt strong on the climbs.',
  plannedSessionId: PLANNED_SESSION_ID,
  fileSha256: FILE_SHA256,
  laps: LAPS,
};

/** Build `count` laps that stay inside every lap bound so only the array rule can fail. */
function buildLaps(count: number): ActivityLap[] {
  return Array.from({ length: count }, (_unused, position) => ({
    index: (position % 500) + 1,
    distanceM: 1000,
    durationS: 300,
    avgHr: null,
  }));
}

/** One failing issue, flattened for assertions: path segments, message, unrecognized keys. */
interface Failure {
  readonly path: string[];
  readonly message: string;
  readonly keys: string[];
}

/** Parse `data` against `activitySchema`, assert the failure, and return every issue. */
function failures(data: unknown): Failure[] {
  const result = activitySchema.safeParse(data);
  expect(result.success).toBe(false);
  if (result.success) {
    return [];
  }
  for (const issue of result.error.issues) {
    expect(issue.message.length).toBeGreaterThan(0);
  }
  return result.error.issues.map((issue) => ({
    path: issue.path.map(String),
    message: issue.message,
    keys: issue.code === 'unrecognized_keys' ? [...issue.keys] : [],
  }));
}

function expectIssue(data: unknown, path: string[]): void {
  expect(failures(data).map((failure) => failure.path)).toContainEqual(path);
}

/** An unknown key is reported on the object that carries it, naming the key in the message. */
function expectUnknownKey(data: unknown, parentPath: string[], key: string): void {
  const matches = failures(data).filter(
    (failure) => JSON.stringify(failure.path) === JSON.stringify(parentPath),
  );
  expect(
    matches.some((failure) => failure.keys.includes(key) && failure.message.includes(key)),
    `expected an unrecognized-key failure for ${key} at ${parentPath.join('.') || '<root>'}`,
  ).toBe(true);
}

describe('activitySchema — shape and happy path (AC-F04-1)', () => {
  it('exposes exactly the envelope plus the sixteen activity fields', () => {
    expect(Object.keys(activitySchema.shape).sort()).toEqual([
      'avgHr',
      'cadence',
      'createdAt',
      'deletedAt',
      'distanceM',
      'elapsedTimeS',
      'elevationGainM',
      'fileSha256',
      'id',
      'laps',
      'localDate',
      'maxHr',
      'movingTimeS',
      'note',
      'painFlag',
      'plannedSessionId',
      'rpe',
      'schemaVersion',
      'source',
      'startTime',
      'updatedAt',
    ]);
  });

  it('embeds the record envelope schemas unchanged', () => {
    expect(activitySchema.shape.id).toBe(recordBaseShape.id);
    expect(activitySchema.shape.schemaVersion).toBe(recordBaseShape.schemaVersion);
    expect(activitySchema.shape.createdAt).toBe(recordBaseShape.createdAt);
    expect(activitySchema.shape.updatedAt).toBe(recordBaseShape.updatedAt);
    expect(activitySchema.shape.deletedAt).toBe(recordBaseShape.deletedAt);
  });

  it('parses the minimal manual activity and returns it unchanged', () => {
    expect(activitySchema.safeParse(MANUAL_ACTIVITY).success).toBe(true);
    expect(activitySchema.parse(MANUAL_ACTIVITY)).toEqual(MANUAL_ACTIVITY);
  });

  it('parses an imported activity with three laps and every metric set', () => {
    expect(activitySchema.safeParse(IMPORTED_ACTIVITY).success).toBe(true);
    expect(activitySchema.parse(IMPORTED_ACTIVITY)).toEqual(IMPORTED_ACTIVITY);
  });

  it('accepts each of the five sources', () => {
    for (const source of ['manual', 'fit', 'gpx', 'tcx', 'strava']) {
      expect(activitySchema.safeParse({ ...MANUAL_ACTIVITY, source }).success, String(source)).toBe(
        true,
      );
    }
  });

  it('treats elapsedTimeS as optional while every other field stays required', () => {
    const { elapsedTimeS, ...withoutElapsed } = IMPORTED_ACTIVITY;
    expect(elapsedTimeS).toBe(12_900);
    expect(activitySchema.safeParse(withoutElapsed).success).toBe(true);
    expect(activitySchema.parse(withoutElapsed).elapsedTimeS).toBeUndefined();
    expect(activitySchema.safeParse({ ...IMPORTED_ACTIVITY, elapsedTimeS: null }).success).toBe(
      false,
    );
  });

  it('accepts the numeric bounds of every metric', () => {
    for (const distanceM of [0.5, 8000, 42_195.5, 500_000]) {
      for (const movingTimeS of [0, 2400, 604_800]) {
        expect(
          activitySchema.safeParse({ ...MANUAL_ACTIVITY, distanceM, movingTimeS }).success,
          `${distanceM} m / ${movingTimeS} s`,
        ).toBe(true);
      }
    }

    for (const elapsedTimeS of [0, 604_800]) {
      expect(activitySchema.safeParse({ ...IMPORTED_ACTIVITY, elapsedTimeS }).success).toBe(true);
    }

    for (const hr of [25, 150, 250]) {
      expect(
        activitySchema.safeParse({ ...IMPORTED_ACTIVITY, avgHr: hr, maxHr: hr }).success,
        `${hr} bpm`,
      ).toBe(true);
    }

    for (const cadence of [0, 182, 300]) {
      expect(activitySchema.safeParse({ ...IMPORTED_ACTIVITY, cadence }).success).toBe(true);
    }

    for (const elevationGainM of [0, 312, 10_000]) {
      expect(activitySchema.safeParse({ ...IMPORTED_ACTIVITY, elevationGainM }).success).toBe(true);
    }

    for (const rpe of [1, 5, 10]) {
      expect(activitySchema.safeParse({ ...IMPORTED_ACTIVITY, rpe }).success).toBe(true);
    }

    expect(
      activitySchema.safeParse({ ...IMPORTED_ACTIVITY, avgHr: null, maxHr: null }).success,
    ).toBe(true);
    expect(activitySchema.safeParse({ ...MANUAL_ACTIVITY, painFlag: true }).success).toBe(true);
    expect(
      activitySchema.safeParse({ ...IMPORTED_ACTIVITY, deletedAt: '2027-01-01T00:00:00Z' }).success,
    ).toBe(true);
  });
});

describe('activitySchema — invalid input (AC-F04-2)', () => {
  it('rejects an unknown source value', () => {
    for (const source of ['garmin', 'MANUAL', 'fit-file', '', null, 1]) {
      expectIssue({ ...MANUAL_ACTIVITY, source }, ['source']);
    }
  });

  it('rejects a non-UTC, offset, impossible or malformed start time', () => {
    for (const startTime of [
      '2026-12-06T05:30:00+07:00',
      '2026-12-06T05:30:00.000+07:00',
      '2026-12-06T05:30:00',
      '2026-12-06',
      '2026-02-30T05:30:00Z',
      '2026-12-06T24:00:00Z',
      '2026-12-06t05:30:00z',
      '',
      20261206,
    ]) {
      expectIssue({ ...MANUAL_ACTIVITY, startTime }, ['startTime']);
    }
  });

  it('rejects a localDate that is not a bare calendar date', () => {
    for (const localDate of [
      '2026-12-06T00:00:00Z',
      '2026-02-30',
      '2026-12-6',
      '20261206',
      '',
      null,
    ]) {
      expectIssue({ ...MANUAL_ACTIVITY, localDate }, ['localDate']);
    }
  });

  it('rejects out-of-range distances and durations', () => {
    for (const distanceM of [0, -1, -0.5, 500_000.01, Number.NaN, Number.POSITIVE_INFINITY]) {
      expectIssue({ ...MANUAL_ACTIVITY, distanceM }, ['distanceM']);
    }

    for (const movingTimeS of [-1, 604_800.01, Number.NaN, Number.POSITIVE_INFINITY]) {
      expectIssue({ ...MANUAL_ACTIVITY, movingTimeS }, ['movingTimeS']);
    }

    for (const elapsedTimeS of [-1, 604_800.01]) {
      expectIssue({ ...IMPORTED_ACTIVITY, elapsedTimeS }, ['elapsedTimeS']);
    }
  });

  it('rejects out-of-range heart rate, cadence, elevation and RPE values', () => {
    for (const avgHr of [24, 251, 150.5, -1, Number.NaN]) {
      expectIssue({ ...IMPORTED_ACTIVITY, avgHr }, ['avgHr']);
    }

    for (const maxHr of [24, 251, 178.5, -1, Number.NaN]) {
      expectIssue({ ...IMPORTED_ACTIVITY, maxHr }, ['maxHr']);
    }

    for (const cadence of [-1, 301, Number.NaN, Number.POSITIVE_INFINITY]) {
      expectIssue({ ...IMPORTED_ACTIVITY, cadence }, ['cadence']);
    }

    for (const elevationGainM of [-1, 10_000.01, Number.NaN]) {
      expectIssue({ ...IMPORTED_ACTIVITY, elevationGainM }, ['elevationGainM']);
    }

    for (const rpe of [0, 11, 5.5, -1, Number.NaN]) {
      expectIssue({ ...IMPORTED_ACTIVITY, rpe }, ['rpe']);
    }
  });

  it('rejects a fileSha256 that is not 64 lowercase hex characters', () => {
    for (const fileSha256 of [
      'abc',
      '',
      'A'.repeat(64),
      'a'.repeat(63),
      'a'.repeat(65),
      'g'.repeat(64),
      'a'.repeat(32),
      `${'a'.repeat(32)} ${'a'.repeat(31)}`,
      123,
    ]) {
      expectIssue({ ...MANUAL_ACTIVITY, fileSha256 }, ['fileSha256']);
    }

    expect(activitySchema.safeParse({ ...MANUAL_ACTIVITY, fileSha256: FILE_SHA256 }).success).toBe(
      true,
    );
    expect(
      activitySchema.safeParse({ ...MANUAL_ACTIVITY, fileSha256: '0123456789abcdef'.repeat(4) })
        .success,
    ).toBe(true);
  });

  it('rejects a non-ULID plannedSessionId and accepts null', () => {
    for (const plannedSessionId of [
      'not-a-ulid',
      '01arz3ndektsv4rrffq69g5fav',
      '01ARZ3NDEKTSV4RRFFQ69G5FA',
      '',
      42,
    ]) {
      expectIssue({ ...MANUAL_ACTIVITY, plannedSessionId }, ['plannedSessionId']);
    }

    expect(activitySchema.safeParse(MANUAL_ACTIVITY).success).toBe(true);
    expect(
      activitySchema.safeParse({ ...MANUAL_ACTIVITY, plannedSessionId: PLANNED_SESSION_ID })
        .success,
    ).toBe(true);
  });

  it('rejects a non-boolean painFlag', () => {
    expectIssue({ ...MANUAL_ACTIVITY, painFlag: 'false' }, ['painFlag']);
    expectIssue({ ...MANUAL_ACTIVITY, painFlag: 0 }, ['painFlag']);
    expectIssue({ ...MANUAL_ACTIVITY, painFlag: null }, ['painFlag']);
    const { painFlag, ...withoutPainFlag } = MANUAL_ACTIVITY;
    expect(painFlag).toBe(false);
    expectIssue(withoutPainFlag, ['painFlag']);
  });

  it('rejects a broken or missing envelope', () => {
    expectIssue({ ...MANUAL_ACTIVITY, id: 'not-a-ulid' }, ['id']);
    expectIssue({ ...MANUAL_ACTIVITY, schemaVersion: 2 }, ['schemaVersion']);
    expectIssue({ ...MANUAL_ACTIVITY, createdAt: '2026-12-06T08:00:00+07:00' }, ['createdAt']);
    expectIssue({ ...MANUAL_ACTIVITY, updatedAt: '2026-12-06' }, ['updatedAt']);
    expectIssue({ ...MANUAL_ACTIVITY, deletedAt: undefined }, ['deletedAt']);
    expectIssue({ ...MANUAL_ACTIVITY, deletedAt: 'yesterday' }, ['deletedAt']);

    const { deletedAt, ...withoutDeletedAt } = MANUAL_ACTIVITY;
    expect(deletedAt).toBeNull();
    expectIssue(withoutDeletedAt, ['deletedAt']);
  });

  it('rejects an extra key at the top level because every level is strict', () => {
    expectUnknownKey({ ...MANUAL_ACTIVITY, paceSecPerKm: 300 }, [], 'paceSecPerKm');
    expectUnknownKey({ ...MANUAL_ACTIVITY, extra: 'nope' }, [], 'extra');
    expectUnknownKey({ ...MANUAL_ACTIVITY, start_time: '2026-12-06T05:30:00Z' }, [], 'start_time');
  });

  it('rejects an own __proto__ key from parsed JSON', () => {
    const json = `${JSON.stringify(MANUAL_ACTIVITY).slice(0, -1)},"__proto__":{"polluted":true}}`;
    const parsed: unknown = JSON.parse(json);
    expectUnknownKey(parsed, [], '__proto__');
  });

  it('reports every failing field with a readable path', () => {
    const report = failures({
      ...MANUAL_ACTIVITY,
      source: 'garmin',
      distanceM: 0,
      movingTimeS: -1,
      rpe: 0,
      cadence: 301,
      elevationGainM: -1,
      fileSha256: 'abc',
      plannedSessionId: 'not-a-ulid',
      extra: true,
    });
    const paths = report.map((failure) => failure.path);
    expect(paths).toContainEqual(['source']);
    expect(paths).toContainEqual(['distanceM']);
    expect(paths).toContainEqual(['movingTimeS']);
    expect(paths).toContainEqual(['rpe']);
    expect(paths).toContainEqual(['cadence']);
    expect(paths).toContainEqual(['elevationGainM']);
    expect(paths).toContainEqual(['fileSha256']);
    expect(paths).toContainEqual(['plannedSessionId']);
    expect(report.some((failure) => failure.keys.includes('extra'))).toBe(true);
  });
});

describe('activitySchema — untrusted note (AC-F04-3)', () => {
  it('accepts null, an empty string and a 200-character note', () => {
    expect(activitySchema.safeParse({ ...MANUAL_ACTIVITY, note: null }).success).toBe(true);
    expect(activitySchema.safeParse({ ...MANUAL_ACTIVITY, note: '' }).success).toBe(true);
    expect(activitySchema.safeParse({ ...MANUAL_ACTIVITY, note: 'x'.repeat(200) }).success).toBe(
      true,
    );
  });

  it('rejects a 201-character note and a non-string note', () => {
    expectIssue({ ...MANUAL_ACTIVITY, note: 'x'.repeat(201) }, ['note']);
    expectIssue({ ...MANUAL_ACTIVITY, note: 42 }, ['note']);
    expectIssue({ ...MANUAL_ACTIVITY, note: undefined }, ['note']);
  });

  it('strips control characters and keeps newlines and tabs', () => {
    const parsed = activitySchema.parse({
      ...MANUAL_ACTIVITY,
      note: 'first\u0000 line\u0007\nsecond\tline\u007f\u009b',
    });
    expect(parsed.note).toBe('first line\nsecond\tline');
  });

  it('keeps HTML markup verbatim as plain text', () => {
    const note = '<b>felt</b> <script>alert(1)</script> &amp; good';
    const result = activitySchema.safeParse({ ...IMPORTED_ACTIVITY, note });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.note).toBe(note);
    }
  });
});

describe('activitySchema — embedded laps (AC-F04-4, REQ-F04-7)', () => {
  it('accepts an empty lap list, a 200-lap list and the 500-lap maximum', () => {
    expect(activitySchema.safeParse({ ...MANUAL_ACTIVITY, laps: [] }).success).toBe(true);
    expect(activitySchema.safeParse({ ...MANUAL_ACTIVITY, laps: buildLaps(200) }).success).toBe(
      true,
    );
    expect(activitySchema.safeParse({ ...MANUAL_ACTIVITY, laps: buildLaps(500) }).success).toBe(
      true,
    );
  });

  it('rejects a 501-lap list on the laps field', () => {
    expectIssue({ ...MANUAL_ACTIVITY, laps: buildLaps(501) }, ['laps']);
  });

  it('rejects a broken lap and names the nested path', () => {
    expectIssue({ ...IMPORTED_ACTIVITY, laps: [{ ...LAP_ONE, distanceM: 0 }] }, [
      'laps',
      '0',
      'distanceM',
    ]);
    expectIssue({ ...IMPORTED_ACTIVITY, laps: [LAP_ONE, { ...LAP_ONE, index: 2, avgHr: 300 }] }, [
      'laps',
      '1',
      'avgHr',
    ]);
  });

  it('rejects an extra key nested in a lap', () => {
    expectUnknownKey(
      { ...IMPORTED_ACTIVITY, laps: [{ ...LAP_ONE, speedMps: 3.4 }] },
      ['laps', '0'],
      'speedMps',
    );
  });
});

describe('activityLapSchema (REQ-F04-5, AC-F04-4)', () => {
  it('exposes exactly the four lap fields and carries no record envelope', () => {
    expect(Object.keys(activityLapSchema.shape).sort()).toEqual([
      'avgHr',
      'distanceM',
      'durationS',
      'index',
    ]);
  });

  it('parses a lap with and without an average heart rate', () => {
    expect(activityLapSchema.safeParse(LAP_ONE).success).toBe(true);
    expect(activityLapSchema.parse(LAP_ONE)).toEqual(LAP_ONE);
    expect(activityLapSchema.safeParse({ ...LAP_ONE, avgHr: null }).success).toBe(true);
  });

  it('accepts the numeric bounds', () => {
    for (const index of [1, 500]) {
      expect(activityLapSchema.safeParse({ ...LAP_ONE, index }).success, `index ${index}`).toBe(
        true,
      );
    }
    for (const distanceM of [0.5, 200_000]) {
      expect(activityLapSchema.safeParse({ ...LAP_ONE, distanceM }).success).toBe(true);
    }
    for (const durationS of [0, 604_800]) {
      expect(activityLapSchema.safeParse({ ...LAP_ONE, durationS }).success).toBe(true);
    }
    for (const avgHr of [25, 250]) {
      expect(activityLapSchema.safeParse({ ...LAP_ONE, avgHr }).success).toBe(true);
    }
  });

  it('rejects an out-of-range or fractional lap index', () => {
    for (const index of [0, 501, -1, 1.5, Number.NaN]) {
      expect(activityLapSchema.safeParse({ ...LAP_ONE, index }).success, String(index)).toBe(false);
    }
    const result = activityLapSchema.safeParse({ ...LAP_ONE, index: 0 });
    expect(result.success).toBe(false);
    if (!result.success) {
      expect(result.error.issues.map((issue) => issue.path.map(String))).toContainEqual(['index']);
      expect(result.error.issues.every((issue) => issue.message.length > 0)).toBe(true);
    }
  });

  it('rejects an out-of-range distance, duration or heart rate', () => {
    for (const distanceM of [0, -1, 200_000.01, Number.NaN]) {
      expect(activityLapSchema.safeParse({ ...LAP_ONE, distanceM }).success).toBe(false);
    }
    for (const durationS of [-1, 604_800.01, Number.NaN]) {
      expect(activityLapSchema.safeParse({ ...LAP_ONE, durationS }).success).toBe(false);
    }
    for (const avgHr of [24, 300, 150.5, Number.NaN]) {
      expect(activityLapSchema.safeParse({ ...LAP_ONE, avgHr }).success).toBe(false);
    }
  });

  it('rejects a missing field, an extra key and non-object input', () => {
    const { avgHr, ...withoutAvgHr } = LAP_ONE;
    expect(avgHr).toBe(148);
    expect(activityLapSchema.safeParse(withoutAvgHr).success).toBe(false);

    const withExtra = activityLapSchema.safeParse({ ...LAP_ONE, paceSecPerKm: 300 });
    expect(withExtra.success).toBe(false);
    if (!withExtra.success) {
      const issue = withExtra.error.issues.find((entry) => entry.code === 'unrecognized_keys');
      expect(issue).toBeDefined();
      if (issue !== undefined && issue.code === 'unrecognized_keys') {
        expect(issue.keys).toContain('paceSecPerKm');
        expect(issue.message).toContain('paceSecPerKm');
      }
    }

    for (const value of [null, undefined, 42, 'lap', [], [LAP_ONE], true]) {
      expect(activityLapSchema.safeParse(value).success).toBe(false);
    }
  });
});

describe('activitySchema — failure modes', () => {
  it('returns a failure instead of throwing for non-object input', () => {
    for (const value of [null, undefined, 42, 'activity', [], true, () => MANUAL_ACTIVITY]) {
      const result = activitySchema.safeParse(value);
      expect(result.success).toBe(false);
    }
  });

  it('never throws from safeParse on malformed input', () => {
    expect(() => activitySchema.safeParse({})).not.toThrow();
    expect(() => activitySchema.safeParse('{')).not.toThrow();
    expect(() => activitySchema.safeParse({ ...MANUAL_ACTIVITY, laps: 'none' })).not.toThrow();
  });
});

describe('@coach/shared barrel — F04 activity exports (REQ-F04-9)', () => {
  it('re-exports activitySchema and activityLapSchema as the exact module bindings', () => {
    expect(barrel.activitySchema).toBe(activitySchema);
    expect(barrel.activityLapSchema).toBe(activityLapSchema);
  });

  it('validates an activity and a lap through the barrel', () => {
    expect(barrel.activitySchema.safeParse(MANUAL_ACTIVITY).success).toBe(true);
    expect(barrel.activitySchema.safeParse({ ...MANUAL_ACTIVITY, distanceM: 0 }).success).toBe(
      false,
    );
    expect(barrel.activityLapSchema.safeParse(LAP_ONE).success).toBe(true);
    expect(barrel.activityLapSchema.safeParse({ ...LAP_ONE, index: 0 }).success).toBe(false);
  });
});
