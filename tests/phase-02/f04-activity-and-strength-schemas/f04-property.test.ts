/**
 * F04 — Seeded property tests (REQ-F04-2..REQ-F04-8).
 *
 * Deterministic: fixed seeds (`mulberry32`), no clock, no network, synthetic
 * data only. Each property runs the card's contracted 10,000 cases.
 *
 *   - 10,000 seeded out-of-range numeric mutations across `Activity`,
 *     `ActivityLap` and `StrengthSet` are rejected and name the mutated field;
 *   - 10,000 seeded unknown keys at every nesting level are rejected on the
 *     parent path with the key named (`unrecognized_keys`, DR-25 B);
 *   - 2,000 seeded in-range synthetic activities round-trip unchanged, and
 *     parsing never mutates the input.
 */
import { describe, expect, it } from 'vitest';

import { activityLapSchema, activitySchema } from '../../../packages/shared/src/domain/activity';
import {
  strengthExerciseSchema,
  strengthSessionSchema,
  strengthSetSchema,
} from '../../../packages/shared/src/domain/strength';
import {
  ENVELOPE_KEYS,
  SOURCES,
  VALID_SHA256,
  VALID_ULID,
  expectUnrecognizedKey,
  importedActivity,
  issuesOf,
  mulberry32,
  randomInt,
  stableStringify,
  validActivity,
  validExercise,
  validLap,
  validSession,
  validSet,
} from './f04-fixtures';

/** Deterministic float in [min, max) from a PRNG. */
function randomFloat(next: () => number, min: number, max: number): number {
  return min + next() * (max - min);
}

interface NumericMutation {
  field: string;
  bad: (next: () => number) => number;
}

const ACTIVITY_MUTATIONS: NumericMutation[] = [
  { field: 'distanceM', bad: (n) => -randomFloat(n, 0, 1000) },
  { field: 'distanceM', bad: (n) => 500000 + randomFloat(n, 0.001, 100000) },
  { field: 'distanceM', bad: (n) => 500000.0001 + randomFloat(n, 0, 1) },
  { field: 'distanceM', bad: (n) => (randomInt(n, 0, 1) === 0 ? Number.NaN : -1) },
  { field: 'distanceM', bad: () => Number.POSITIVE_INFINITY },
  { field: 'movingTimeS', bad: (n) => -randomFloat(n, 0.001, 10000) },
  { field: 'movingTimeS', bad: (n) => 604800 + randomFloat(n, 0.001, 10000) },
  { field: 'elapsedTimeS', bad: (n) => -randomFloat(n, 0.001, 10000) },
  { field: 'elapsedTimeS', bad: (n) => 604800 + randomFloat(n, 0.001, 10000) },
  { field: 'avgHr', bad: (n) => randomInt(n, -1000, 24) },
  { field: 'avgHr', bad: (n) => randomInt(n, 251, 1000) },
  { field: 'avgHr', bad: (n) => randomInt(n, 25, 249) + 0.5 },
  { field: 'maxHr', bad: (n) => randomInt(n, -1000, 24) },
  { field: 'maxHr', bad: (n) => randomInt(n, 251, 1000) },
  { field: 'maxHr', bad: (n) => randomInt(n, 25, 249) + 0.5 },
  { field: 'cadence', bad: (n) => -randomFloat(n, 0.001, 1000) },
  { field: 'cadence', bad: (n) => 300 + randomFloat(n, 0.001, 1000) },
  { field: 'elevationGainM', bad: (n) => -randomFloat(n, 0.001, 1000) },
  { field: 'elevationGainM', bad: (n) => 10000 + randomFloat(n, 0.001, 10000) },
  { field: 'rpe', bad: (n) => randomInt(n, -1000, 0) },
  { field: 'rpe', bad: (n) => randomInt(n, 11, 1000) },
  { field: 'rpe', bad: (n) => randomInt(n, 1, 9) + 0.5 },
];

const LAP_MUTATIONS: NumericMutation[] = [
  { field: 'index', bad: (n) => randomInt(n, -1000, 0) },
  { field: 'index', bad: (n) => randomInt(n, 501, 1000) },
  { field: 'index', bad: (n) => randomInt(n, 1, 499) + 0.5 },
  { field: 'distanceM', bad: (n) => -randomFloat(n, 0, 1000) },
  { field: 'distanceM', bad: (n) => 200000 + randomFloat(n, 0.001, 1000) },
  { field: 'durationS', bad: (n) => -randomFloat(n, 0.001, 1000) },
  { field: 'durationS', bad: (n) => 604800 + randomFloat(n, 0.001, 1000) },
  { field: 'avgHr', bad: (n) => randomInt(n, -1000, 24) },
  { field: 'avgHr', bad: (n) => randomInt(n, 251, 1000) },
  { field: 'avgHr', bad: (n) => randomInt(n, 25, 249) + 0.5 },
];

const SET_MUTATIONS: NumericMutation[] = [
  { field: 'setNo', bad: (n) => randomInt(n, -1000, 0) },
  { field: 'setNo', bad: (n) => randomInt(n, 21, 1000) },
  { field: 'setNo', bad: (n) => randomInt(n, 1, 19) + 0.5 },
  { field: 'reps', bad: (n) => randomInt(n, 0, 9) + 0.5 },
  { field: 'reps', bad: (n) => randomInt(n, -1000, -1) },
  { field: 'reps', bad: (n) => randomInt(n, 101, 1000) },
  { field: 'plannedReps', bad: (n) => randomInt(n, -1000, -1) },
  { field: 'plannedReps', bad: (n) => randomInt(n, 101, 1000) },
  { field: 'plannedReps', bad: (n) => randomInt(n, 0, 99) + 0.5 },
  { field: 'weightKg', bad: (n) => -randomFloat(n, 0.001, 1000) },
  { field: 'weightKg', bad: (n) => 500 + randomFloat(n, 0.001, 1000) },
  { field: 'plannedWeightKg', bad: (n) => -randomFloat(n, 0.001, 1000) },
  { field: 'plannedWeightKg', bad: (n) => 500 + randomFloat(n, 0.001, 1000) },
];

describe('F04 property — 10,000 seeded out-of-range numerics are rejected on their field', () => {
  it('rejects every generated mutation and names the mutated field', { timeout: 120000 }, () => {
    const next = mulberry32(20260204);
    const failures: string[] = [];

    for (let index = 0; index < 10000; index += 1) {
      const family = randomInt(next, 0, 2);
      if (family === 0) {
        const mutation = ACTIVITY_MUTATIONS[randomInt(next, 0, ACTIVITY_MUTATIONS.length - 1)];
        const value = mutation.bad(next);
        const result = activitySchema.safeParse(validActivity({ [mutation.field]: value }));
        if (result.success) {
          failures.push(`activity.${mutation.field} accepted ${String(value)}`);
        } else {
          const named = result.error.issues.some(
            (issue) => issue.path.join('.') === mutation.field,
          );
          if (!named) {
            failures.push(
              `activity.${mutation.field}=${String(value)} reported ${JSON.stringify(
                result.error.issues.map((issue) => issue.path.join('.')),
              )}`,
            );
          }
        }
      } else if (family === 1) {
        const mutation = LAP_MUTATIONS[randomInt(next, 0, LAP_MUTATIONS.length - 1)];
        const value = mutation.bad(next);
        const result = activitySchema.safeParse(
          validActivity({ laps: [validLap({ [mutation.field]: value })] }),
        );
        if (result.success) {
          failures.push(`lap.${mutation.field} accepted ${String(value)}`);
        } else {
          const named = result.error.issues.some(
            (issue) => issue.path.join('.') === `laps.0.${mutation.field}`,
          );
          if (!named) {
            failures.push(
              `lap.${mutation.field}=${String(value)} reported ${JSON.stringify(
                result.error.issues.map((issue) => issue.path.join('.')),
              )}`,
            );
          }
        }
      } else {
        const mutation = SET_MUTATIONS[randomInt(next, 0, SET_MUTATIONS.length - 1)];
        const value = mutation.bad(next);
        const result = strengthSetSchema.safeParse(validSet({ [mutation.field]: value }));
        if (result.success) {
          failures.push(`set.${mutation.field} accepted ${String(value)}`);
        } else {
          const named = result.error.issues.some(
            (issue) => issue.path.join('.') === mutation.field,
          );
          if (!named) {
            failures.push(
              `set.${mutation.field}=${String(value)} reported ${JSON.stringify(
                result.error.issues.map((issue) => issue.path.join('.')),
              )}`,
            );
          }
        }
      }
      if (failures.length > 0) {
        break;
      }
    }

    expect(failures).toEqual([]);
  });
});

describe('F04 property — 10,000 seeded unknown keys are rejected at every level', () => {
  const KNOWN_KEYS = new Set<string>([
    ...ENVELOPE_KEYS,
    'source',
    'startTime',
    'localDate',
    'distanceM',
    'movingTimeS',
    'elapsedTimeS',
    'avgHr',
    'maxHr',
    'cadence',
    'elevationGainM',
    'rpe',
    'painFlag',
    'note',
    'plannedSessionId',
    'fileSha256',
    'laps',
    'date',
    'template',
    'exercises',
    'exerciseId',
    'name',
    'skipped',
    'skipReason',
    'sets',
    'setNo',
    'plannedReps',
    'plannedWeightKg',
    'reps',
    'weightKg',
    'done',
    'index',
    'durationS',
  ]);

  it(
    'rejects every generated unknown key on the parent path (DR-25 B)',
    { timeout: 120000 },
    () => {
      const next = mulberry32(20260205);
      const failures: string[] = [];

      for (let index = 0; index < 10000; index += 1) {
        let key = `extra_${randomInt(next, 0, 999999)}`;
        while (KNOWN_KEYS.has(key)) {
          key = `${key}_`;
        }
        const value = randomInt(next, 0, 100);
        const target = randomInt(next, 0, 6);

        try {
          if (target === 0) {
            expectUnrecognizedKey(
              activitySchema,
              { ...validActivity(), [key]: value },
              key,
              '',
              `activity root + ${key}`,
            );
          } else if (target === 1) {
            expectUnrecognizedKey(
              activitySchema,
              validActivity({ laps: [{ ...validLap(), [key]: value }] }),
              key,
              'laps.0',
              `activity lap + ${key}`,
            );
          } else if (target === 2) {
            expectUnrecognizedKey(
              strengthExerciseSchema,
              { ...validExercise(), [key]: value },
              key,
              '',
              `exercise root + ${key}`,
            );
          } else if (target === 3) {
            expectUnrecognizedKey(
              strengthExerciseSchema,
              validExercise({ sets: [{ ...validSet(), [key]: value }] }),
              key,
              'sets.0',
              `exercise set + ${key}`,
            );
          } else if (target === 4) {
            expectUnrecognizedKey(
              strengthSessionSchema,
              { ...validSession(), [key]: value },
              key,
              '',
              `session root + ${key}`,
            );
          } else if (target === 5) {
            expectUnrecognizedKey(
              strengthSessionSchema,
              validSession({ exercises: [{ ...validExercise(), [key]: value }] }),
              key,
              'exercises.0',
              `session exercise + ${key}`,
            );
          } else {
            expectUnrecognizedKey(
              strengthSessionSchema,
              validSession({
                exercises: [{ ...validExercise(), sets: [{ ...validSet(), [key]: value }] }],
              }),
              key,
              'exercises.0.sets.0',
              `session exercise set + ${key}`,
            );
          }
        } catch (error) {
          failures.push(error instanceof Error ? error.message : String(error));
        }

        if (failures.length > 0) {
          break;
        }
      }

      expect(failures).toEqual([]);
    },
  );
});

describe('F04 property — 2,000 seeded in-range activities round-trip unchanged', () => {
  it(
    'parses every generated in-range activity and returns the same data',
    { timeout: 60000 },
    () => {
      const next = mulberry32(20260206);
      const dates = ['2024-02-29', '2025-01-01', '2026-08-23', '2027-11-07'];
      const starts = [
        '2026-12-06T05:30:00.000Z',
        '2026-12-06T22:45:10.500Z',
        '2027-01-01T00:00:00.000Z',
      ];
      const failures: string[] = [];

      for (let index = 0; index < 2000; index += 1) {
        const lapCount = randomInt(next, 0, 4);
        const laps = Array.from({ length: lapCount }, (_value, lapIndex) => ({
          index: lapIndex + 1,
          distanceM: randomFloat(next, 1, 20000),
          durationS: randomFloat(next, 0, 3600),
          avgHr: randomInt(next, 0, 3) === 0 ? null : randomInt(next, 25, 250),
        }));
        const input = validActivity({
          source: SOURCES[randomInt(next, 0, SOURCES.length - 1)],
          startTime: starts[randomInt(next, 0, starts.length - 1)],
          localDate: dates[randomInt(next, 0, dates.length - 1)],
          distanceM: randomFloat(next, 1, 500000),
          movingTimeS: randomFloat(next, 0, 604800),
          avgHr: randomInt(next, 0, 2) === 0 ? null : randomInt(next, 25, 250),
          maxHr: randomInt(next, 0, 2) === 0 ? null : randomInt(next, 25, 250),
          cadence: randomInt(next, 0, 2) === 0 ? null : randomFloat(next, 0, 300),
          elevationGainM: randomInt(next, 0, 2) === 0 ? null : randomFloat(next, 0, 10000),
          rpe: randomInt(next, 0, 2) === 0 ? null : randomInt(next, 1, 10),
          painFlag: randomInt(next, 0, 1) === 1,
          note: null,
          plannedSessionId: randomInt(next, 0, 1) === 0 ? null : VALID_ULID,
          fileSha256: randomInt(next, 0, 1) === 0 ? null : VALID_SHA256,
          laps,
        });
        if (randomInt(next, 0, 1) === 0) {
          input.elapsedTimeS = randomFloat(next, 0, 604800);
        }

        const result = activitySchema.safeParse(input);
        if (!result.success) {
          failures.push(
            `iteration ${index} rejected: ${JSON.stringify(
              result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.code}`),
            )}`,
          );
        } else if (stableStringify(result.data) !== stableStringify(input)) {
          failures.push(`iteration ${index} did not round-trip unchanged`);
        }

        if (failures.length > 0) {
          break;
        }
      }

      expect(failures).toEqual([]);
    },
  );

  it('never mutates the input records (deep snapshot is byte-identical after parsing)', () => {
    const records = [
      validActivity(),
      importedActivity(),
      validSession(),
      validExercise(),
      validSet(),
      validLap(),
    ];
    const snapshot = JSON.stringify(records);
    activitySchema.safeParse(records[0]);
    activitySchema.safeParse(records[1]);
    strengthSessionSchema.safeParse(records[2]);
    strengthExerciseSchema.safeParse(records[3]);
    strengthSetSchema.safeParse(records[4]);
    activityLapSchema.safeParse(records[5]);
    expect(JSON.stringify(records)).toBe(snapshot);
  });

  it('repeated parses of the same payload are deterministic', () => {
    const input = importedActivity();
    const first = activitySchema.safeParse(input);
    const second = activitySchema.safeParse(input);
    expect(first.success).toBe(true);
    expect(second.success).toBe(true);
    if (first.success && second.success) {
      expect(second.data).toEqual(first.data);
    }
  });
});

describe('F04 property — array ceilings hold at scale', () => {
  it('accepts — and never exceeds — the contracted array ceilings across seeded lengths', () => {
    const next = mulberry32(20260207);
    const lapCounts = [0, 1, 2, 250, 499, 500];
    for (let index = 0; index < 100; index += 1) {
      const count = lapCounts[randomInt(next, 0, lapCounts.length - 1)];
      const laps = Array.from({ length: count }, (_value, lapIndex) => ({
        index: (lapIndex % 500) + 1,
        distanceM: randomFloat(next, 1, 20000),
        durationS: randomFloat(next, 0, 3600),
        avgHr: null,
      }));
      expect(activitySchema.safeParse(validActivity({ laps })).success, `${count} laps`).toBe(true);
      expect(
        activitySchema.safeParse(validActivity({ laps: [...laps, ...laps.slice(0, 1)] })).success,
        `${count + 1} laps`,
      ).toBe(count + 1 <= 500);
    }
  });

  it('reports array-ceiling failures without inspecting element paths', () => {
    const issues = issuesOf(
      strengthSessionSchema,
      validSession({
        exercises: Array.from({ length: 31 }, (_value, index) =>
          validExercise({ exerciseId: `e-${index}`, sets: [validSet()] }),
        ),
      }),
      '31 exercises',
    );
    expect(issues.some((issue) => issue.path.join('.') === 'exercises')).toBe(true);
  });
});
