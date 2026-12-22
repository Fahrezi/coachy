import { activitySchema } from '@coach/shared';
import { describe, expect, it } from 'vitest';

import { buildActivityRecord, createActivityId, deriveLocalDate } from './activity';
import type { ActivityDraft } from './types';

const ID = '01JQ0Z9W3M4N5P6Q7R8S9T0V1X';
const NOW = '2026-03-01T08:00:00.000Z';

function draft(overrides: Partial<ActivityDraft> = {}): ActivityDraft {
  return {
    source: 'fit',
    startTime: '2026-03-01T06:15:00.000Z',
    distanceM: 10_240,
    movingTimeS: 3_012,
    elapsedTimeS: 3_120,
    avgHr: 148,
    maxHr: 171,
    cadence: 176,
    elevationGainM: 84,
    rpe: 6,
    painFlag: false,
    note: 'Steady with 4 x 1 km',
    laps: [
      { index: 1, distanceM: 1_000, durationS: 291, avgHr: 145 },
      { index: 2, distanceM: 1_000, durationS: 286, avgHr: 152 },
    ],
    fileSha256: 'b'.repeat(64),
    plannedSessionId: null,
    ...overrides,
  };
}

describe('buildActivityRecord', () => {
  it('builds the exact stored record from a draft and injected deps', () => {
    const record = buildActivityRecord(draft(), { id: ID, now: NOW, localDate: '2026-03-01' });

    expect(record).toStrictEqual({
      id: ID,
      schemaVersion: 1,
      createdAt: NOW,
      updatedAt: NOW,
      deletedAt: null,
      source: 'fit',
      startTime: '2026-03-01T06:15:00.000Z',
      localDate: '2026-03-01',
      distanceM: 10_240,
      movingTimeS: 3_012,
      elapsedTimeS: 3_120,
      avgHr: 148,
      maxHr: 171,
      cadence: 176,
      elevationGainM: 84,
      rpe: 6,
      painFlag: false,
      note: 'Steady with 4 x 1 km',
      plannedSessionId: null,
      fileSha256: 'b'.repeat(64),
      laps: [
        { index: 1, distanceM: 1_000, durationS: 291, avgHr: 145 },
        { index: 2, distanceM: 1_000, durationS: 286, avgHr: 152 },
      ],
    });
  });

  it('validates its result under the shared activity schema', () => {
    const record = buildActivityRecord(draft(), { id: ID, now: NOW, localDate: '2026-03-01' });

    expect(activitySchema.parse(record)).toStrictEqual(record);
  });

  it('omits elapsedTimeS when the draft recorded none', () => {
    const record = buildActivityRecord(draft({ elapsedTimeS: null }), {
      id: ID,
      now: NOW,
      localDate: '2026-03-01',
    });

    expect('elapsedTimeS' in record).toBe(false);
    expect(activitySchema.safeParse(record).success).toBe(true);
  });

  it('copies laps instead of sharing the draft array', () => {
    const source = draft();
    const record = buildActivityRecord(source, { id: ID, now: NOW, localDate: '2026-03-01' });

    source.laps[0]!.distanceM = 1;

    expect(record.laps[0]?.distanceM).toBe(1_000);
  });

  it('refuses a record the shared schema rejects', () => {
    // A hand-built draft (not through `parseActivityDraft`) must still fail closed.
    expect(() =>
      buildActivityRecord(draft({ distanceM: 0 }), { id: ID, now: NOW, localDate: '2026-03-01' }),
    ).toThrow();

    expect(() =>
      buildActivityRecord(draft({ note: 'n'.repeat(201) }), {
        id: ID,
        now: NOW,
        localDate: '2026-03-01',
      }),
    ).toThrow();

    // An uppercase digest is refused, never silently lowercased.
    expect(() =>
      buildActivityRecord(draft({ fileSha256: 'AB'.repeat(32) }), {
        id: ID,
        now: NOW,
        localDate: '2026-03-01',
      }),
    ).toThrow();

    expect(() =>
      buildActivityRecord(draft(), { id: 'not-a-ulid', now: NOW, localDate: '2026-03-01' }),
    ).toThrow();

    expect(() =>
      buildActivityRecord(draft(), { id: ID, now: NOW, localDate: '2026-02-30' }),
    ).toThrow();
  });
});

describe('createActivityId', () => {
  it('mints a canonical ULID from the injected clock and bytes', () => {
    const id = createActivityId(0, () => new Uint8Array(10));

    expect(id).toBe('0'.repeat(26));
    expect(activitySchema.shape.id.safeParse(id).success).toBe(true);

    const again = createActivityId(1_772_345_600_000, (count) => new Uint8Array(count).fill(7));
    expect(activitySchema.shape.id.safeParse(again).success).toBe(true);
  });

  it('is deterministic for the same clock and bytes', () => {
    const bytes = (count: number): Uint8Array => new Uint8Array(count).fill(3);

    expect(createActivityId(1_772_345_600_000, bytes)).toBe(
      createActivityId(1_772_345_600_000, bytes),
    );
  });

  it('propagates a RangeError for an invalid clock or byte source', () => {
    expect(() => createActivityId(-1, () => new Uint8Array(10))).toThrow(RangeError);
    expect(() => createActivityId(1.5, () => new Uint8Array(10))).toThrow(RangeError);
    expect(() => createActivityId(0, () => new Uint8Array(9))).toThrow(RangeError);
  });
});

describe('deriveLocalDate', () => {
  it('maps one UTC instant to each injected IANA zone date', () => {
    const startTime = '2026-03-01T23:30:00.000Z';

    expect(deriveLocalDate(startTime, 'Asia/Jakarta')).toBe('2026-03-02');
    expect(deriveLocalDate(startTime, 'Pacific/Kiritimati')).toBe('2026-03-02');
    expect(deriveLocalDate(startTime, 'UTC')).toBe('2026-03-01');
    expect(deriveLocalDate(startTime, 'America/Los_Angeles')).toBe('2026-03-01');
  });

  it('ignores the process TZ', () => {
    const startTime = '2026-03-01T23:30:00.000Z';
    // `apps/web` carries no `@types/node`, so the ambient `process` is reached structurally.
    const env = (globalThis as { process?: { env: Record<string, string | undefined> } }).process
      ?.env;
    const original = env?.TZ;

    try {
      if (env !== undefined) {
        env.TZ = 'Pacific/Kiritimati';
      }
      const inKiritimati = deriveLocalDate(startTime, 'Asia/Jakarta');
      if (env !== undefined) {
        env.TZ = 'America/Los_Angeles';
      }
      const inLosAngeles = deriveLocalDate(startTime, 'Asia/Jakarta');

      expect(inKiritimati).toBe('2026-03-02');
      expect(inLosAngeles).toBe(inKiritimati);
    } finally {
      if (env !== undefined) {
        if (original === undefined) {
          delete env.TZ;
        } else {
          env.TZ = original;
        }
      }
    }
  });

  it('throws a RangeError for an unknown zone or a malformed instant', () => {
    expect(() => deriveLocalDate('2026-03-01T06:15:00.000Z', 'Mars/Olympus')).toThrow(RangeError);
    expect(() => deriveLocalDate('2026-03-01 06:15', 'UTC')).toThrow(RangeError);
    expect(() => deriveLocalDate('2026-03-01T06:15:00.000Z', '')).toThrow(RangeError);
  });
});
