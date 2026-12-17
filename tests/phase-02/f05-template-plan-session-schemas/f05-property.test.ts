/**
 * F05 — Seeded property tests (REQ-F05-1 .. REQ-F05-8).
 *
 * Deterministic: fixed seeds (`mulberry32`), no clock, no network, synthetic
 * data only. The card's engine-style coverage runs the contracted 10,000 cases
 * (Required Test Coverage + the phase plan's property-test convention):
 *
 *   - 10,000 seeded out-of-range numeric mutations across `Template`, `Plan`,
 *     `PlanWeek`, `PlannedSession` and `PlannedTarget` are rejected and name the
 *     mutated field;
 *   - 10,000 seeded unknown keys at every nesting level are rejected on the
 *     parent path with the key named (`unrecognized_keys`, DR-25 B);
 *   - 1,000 seeded in-range templates and 500 seeded plans round-trip unchanged
 *     and are never mutated;
 *   - array ceilings hold at scale.
 */
import { describe, expect, it } from 'vitest';

import { templateSchema } from '../../../packages/shared/src/domain/template';
import {
  planSchema,
  planWeekSchema,
  plannedSessionSchema,
  plannedTargetSchema,
} from '../../../packages/shared/src/domain/plan';
import {
  PHASES,
  PLAN_WEEK_KEYS,
  PLANNED_SESSION_KEYS,
  PLANNED_TARGET_KEYS,
  TEMPLATE_KEYS,
  TEMPLATE_SESSION_SLOTS,
  WEEKDAYS,
  expectUnrecognizedKey,
  longSession,
  longString,
  mulberry32,
  pick,
  plan,
  planWeek,
  plannedTarget,
  qualitySession,
  randomFloat,
  randomInt,
  rejectPaths,
  stableStringify,
  strengthSession,
  template,
  withPath,
} from './f05-fixtures';
import type { Parseable } from './f05-fixtures';

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** A canonical ULID for a small index (26 chars, first char 0-7). */
function ulidFor(index: number): string {
  const low = index % 32;
  const high = Math.floor(index / 32) % 32;
  return `01ARZ3NDEKTSV4RRFFQ69G5F${CROCKFORD[high]}${CROCKFORD[low]}`;
}

/** Deterministic lowercase hex string of the requested length. */
function randomHex(next: () => number, length: number): string {
  const digits = '0123456789abcdef';
  let value = '';
  for (let index = 0; index < length; index += 1) {
    value += digits[randomInt(next, 0, 15)];
  }
  return value;
}

/** A random subset (0-7 entries) without duplicates, from the weekday enum. */
function randomWeekdaySubset(next: () => number): string[] {
  const pool = [...WEEKDAYS];
  for (let index = pool.length - 1; index > 0; index -= 1) {
    const swap = randomInt(next, 0, index);
    [pool[index], pool[swap]] = [pool[swap], pool[index]];
  }
  return pool.slice(0, randomInt(next, 0, 7));
}

/** A random in-range segment (every optional field may be absent). */
function randomSegment(next: () => number, index: number): Record<string, unknown> {
  const segment: Record<string, unknown> = { type: `seg-${index}` };
  const distance = randomInt(next, 0, 3);
  if (distance === 0) {
    segment.distanceKm = randomFloat(next, 0.5, 200);
  } else if (distance === 1) {
    segment.distanceKm = pick(next, ['fill', 'progress', 'progress-8']);
  }
  if (randomInt(next, 0, 1) === 0) {
    segment.pace = pick(next, [
      'easy_slow',
      'easy_fast',
      'threshold',
      'interval',
      'rep',
      'marathon',
      'goal',
      'current_race',
      'threshold+5s',
      'rep-3s',
    ]);
  }
  if (randomInt(next, 0, 1) === 0) {
    segment.count = randomInt(next, 1, 100);
  }
  if (randomInt(next, 0, 1) === 0) {
    segment.seconds = randomInt(next, 1, 3600);
  }
  return segment;
}

/** A random in-range §4.1-shaped template (every bound respected). */
function randomTemplate(next: () => number): Record<string, unknown> {
  const value: Record<string, unknown> = {
    schemaVersion: 1,
    id: `tpl-${randomInt(next, 0, 999999)}`,
    name: `Template ${randomInt(next, 0, 999999)}`,
    target: { distance_m: randomFloat(next, 0.5, 200000) },
    runsPerWeek: randomInt(next, 1, 14),
    weeks: {
      min: randomInt(next, 1, 104),
      ideal: randomInt(next, 1, 104),
      max: randomInt(next, 1, 104),
    },
    constraints: {
      maxWeeklyIncreasePct: randomInt(next, 0, 100),
      allowLongRunShareAbove: randomFloat(next, 0, 1),
      recoveryWeekEvery: randomInt(next, 1, 12),
      recoveryWeekFactor: randomFloat(next, 0, 1),
      maxLongRunKm: randomFloat(next, 0, 200),
      taperWeeks: randomInt(next, 0, 16),
    },
    weekPattern: {
      quality: pick(next, WEEKDAYS),
      long: pick(next, WEEKDAYS),
      strength: randomWeekdaySubset(next),
    },
    phases: Array.from({ length: randomInt(next, 1, 5) }, (_value, index) => ({
      name: `phase-${index}`,
      fraction: randomFloat(next, 0, 1),
    })),
    progression: {
      long: {
        startKm:
          randomInt(next, 0, 1) === 0
            ? randomFloat(next, 0.5, 200)
            : pick(next, [
                'max(longestRecentRunKm + 1, 10)',
                'min(peakKm, 12)',
                'round(avgWeeklyKm / 2)',
              ]),
        peakKm: randomFloat(next, 0.5, 200),
        stepKm: randomFloat(next, 0.5, 5),
      },
      quality: {
        startKm: randomFloat(next, 0.5, 200),
        peakKm: randomFloat(next, 0.5, 200),
      },
    },
    sessions: Array.from({ length: randomInt(next, 1, 5) }, (_value, index) => ({
      id: `session-${index}`,
      phase: `phase-${randomInt(next, 0, 4)}`,
      slot: pick(next, TEMPLATE_SESSION_SLOTS),
      kind: `kind-${index}`,
      segments: Array.from({ length: randomInt(next, 1, 3) }, (_segment, segmentIndex) =>
        randomSegment(next, segmentIndex),
      ),
    })),
  };

  if (randomInt(next, 0, 1) === 0) {
    value.author = `author-${randomInt(next, 0, 999)}`;
  }
  const tests = randomInt(next, 0, 2);
  if (tests > 0) {
    value.tests = Array.from({ length: tests }, (_value, index) => ({
      week:
        randomInt(next, 0, 1) === 0
          ? randomInt(next, 1, 104)
          : `fraction:0.${randomInt(next, 10, 99)}`,
      kind: `test-${index}`,
      distance_m: randomFloat(next, 0.5, 200000),
      label: `label ${index}`,
    }));
  }
  return value;
}

/** A random in-range planned session, slot-consistent with the strength rule. */
function randomPlannedSession(
  next: () => number,
  index: number,
  weekNo: number,
): Record<string, unknown> {
  const slot = pick(next, ['quality', 'long', 'strength'] as const);
  const base =
    slot === 'strength' ? strengthSession() : slot === 'long' ? longSession() : qualitySession();
  return {
    ...base,
    id: ulidFor(index),
    weekNo,
    day: pick(next, WEEKDAYS),
    date: pick(next, ['2026-02-28', '2026-12-07', '2027-01-01', '2024-02-29']),
    plannedDistanceM: randomFloat(next, 0, 200000),
    targets: Array.from({ length: randomInt(next, 0, 3) }, (_value, targetIndex) => ({
      label: `target-${targetIndex}`,
      paceSecPerKm: randomInt(next, 0, 1) === 0 ? null : randomInt(next, 1, 3600),
    })),
    templateSessionId: randomInt(next, 0, 1) === 0 ? null : `ts-${index}`,
    ...(slot === 'strength'
      ? { strengthTemplate: pick(next, ['A', 'B', 'C'] as const) }
      : { strengthTemplate: null }),
  };
}

/** A random in-range plan (envelope + templateId + version + inputHash + weeks). */
function randomPlan(next: () => number): Record<string, unknown> {
  const weekCount = randomInt(next, 1, 3);
  let sessionIndex = 0;
  return {
    id: ulidFor(1000),
    schemaVersion: 1,
    createdAt: '2026-12-06T05:30:00.000Z',
    updatedAt: pick(next, ['2026-12-06T05:30:00.000Z', '2026-12-07T09:15:10.250Z']),
    deletedAt: randomInt(next, 0, 3) === 0 ? '2026-12-20T00:00:00.000Z' : null,
    templateId: `template-${randomInt(next, 0, 999)}`,
    version: randomInt(next, 1, 50),
    inputHash: randomHex(next, randomInt(next, 1, 128)),
    weeks: Array.from({ length: weekCount }, (_value, weekIndex) => {
      const weekNo = weekIndex + 1;
      return {
        weekNo,
        phase: pick(next, PHASES),
        startDate: pick(next, ['2026-12-07', '2026-12-14', '2027-01-04']),
        plannedKm: randomFloat(next, 0, 500),
        isRecovery: randomInt(next, 0, 1) === 1,
        sessions: Array.from({ length: randomInt(next, 1, 4) }, () => {
          sessionIndex += 1;
          return randomPlannedSession(next, sessionIndex, weekNo);
        }),
      };
    }),
  };
}

interface Mutation {
  family: 'template' | 'plan' | 'week' | 'session' | 'target';
  path: string;
  bad: (next: () => number) => unknown;
}

const TEMPLATE_MUTATIONS: Mutation[] = [
  { family: 'template', path: 'runsPerWeek', bad: (n) => randomInt(n, -100, 0) },
  { family: 'template', path: 'runsPerWeek', bad: (n) => randomInt(n, 15, 500) },
  { family: 'template', path: 'runsPerWeek', bad: (n) => randomInt(n, 1, 13) + 0.5 },
  { family: 'template', path: 'weeks.min', bad: (n) => randomInt(n, -100, 0) },
  { family: 'template', path: 'weeks.ideal', bad: (n) => randomInt(n, 105, 500) },
  { family: 'template', path: 'weeks.max', bad: (n) => randomInt(n, 1, 103) + 0.5 },
  { family: 'template', path: 'target.distance_m', bad: (n) => -randomFloat(n, 0.001, 1000) },
  {
    family: 'template',
    path: 'target.distance_m',
    bad: (n) => 200000.001 + randomFloat(n, 0, 1000),
  },
  { family: 'template', path: 'target.distance_m', bad: () => 0 },
  { family: 'template', path: 'target.distance_m', bad: () => Number.NaN },
  { family: 'template', path: 'target.distance_m', bad: () => Number.POSITIVE_INFINITY },
  {
    family: 'template',
    path: 'constraints.maxWeeklyIncreasePct',
    bad: (n) => -randomFloat(n, 0.001, 1000),
  },
  {
    family: 'template',
    path: 'constraints.maxWeeklyIncreasePct',
    bad: (n) => 100.001 + randomFloat(n, 0, 1000),
  },
  {
    family: 'template',
    path: 'constraints.allowLongRunShareAbove',
    bad: (n) => -randomFloat(n, 0.001, 1),
  },
  {
    family: 'template',
    path: 'constraints.allowLongRunShareAbove',
    bad: (n) => 1.001 + randomFloat(n, 0, 1),
  },
  { family: 'template', path: 'constraints.recoveryWeekEvery', bad: (n) => randomInt(n, -100, 0) },
  { family: 'template', path: 'constraints.recoveryWeekEvery', bad: (n) => randomInt(n, 13, 500) },
  {
    family: 'template',
    path: 'constraints.recoveryWeekEvery',
    bad: (n) => randomInt(n, 1, 11) + 0.5,
  },
  {
    family: 'template',
    path: 'constraints.recoveryWeekFactor',
    bad: (n) => -randomFloat(n, 0.001, 1),
  },
  {
    family: 'template',
    path: 'constraints.recoveryWeekFactor',
    bad: (n) => 1.001 + randomFloat(n, 0, 1),
  },
  {
    family: 'template',
    path: 'constraints.maxLongRunKm',
    bad: (n) => -randomFloat(n, 0.001, 1000),
  },
  {
    family: 'template',
    path: 'constraints.maxLongRunKm',
    bad: (n) => 200.001 + randomFloat(n, 0, 1000),
  },
  { family: 'template', path: 'constraints.taperWeeks', bad: (n) => randomInt(n, -100, -1) },
  { family: 'template', path: 'constraints.taperWeeks', bad: (n) => randomInt(n, 17, 500) },
  { family: 'template', path: 'constraints.taperWeeks', bad: (n) => randomInt(n, 1, 15) + 0.5 },
  { family: 'template', path: 'phases.0.fraction', bad: (n) => -randomFloat(n, 0.001, 10) },
  { family: 'template', path: 'phases.0.fraction', bad: (n) => 1.001 + randomFloat(n, 0, 10) },
  {
    family: 'template',
    path: 'progression.long.startKm',
    bad: (n) => -randomFloat(n, 0.001, 1000),
  },
  {
    family: 'template',
    path: 'progression.long.startKm',
    bad: (n) => 200.001 + randomFloat(n, 0, 1000),
  },
  { family: 'template', path: 'progression.long.startKm', bad: () => 0 },
  {
    family: 'template',
    path: 'progression.quality.startKm',
    bad: (n) => -randomFloat(n, 0.001, 1000),
  },
  {
    family: 'template',
    path: 'progression.quality.startKm',
    bad: (n) => 200.001 + randomFloat(n, 0, 1000),
  },
  {
    family: 'template',
    path: 'sessions.0.segments.0.distanceKm',
    bad: (n) => -randomFloat(n, 0.001, 1000),
  },
  {
    family: 'template',
    path: 'sessions.0.segments.0.distanceKm',
    bad: (n) => 200.001 + randomFloat(n, 0, 1000),
  },
  { family: 'template', path: 'sessions.0.segments.0.distanceKm', bad: () => 0 },
  { family: 'template', path: 'sessions.0.segments.1.count', bad: (n) => randomInt(n, -100, 0) },
  { family: 'template', path: 'sessions.0.segments.1.count', bad: (n) => randomInt(n, 101, 500) },
  {
    family: 'template',
    path: 'sessions.0.segments.1.count',
    bad: (n) => randomInt(n, 1, 99) + 0.5,
  },
  { family: 'template', path: 'sessions.0.segments.1.seconds', bad: (n) => randomInt(n, -100, 0) },
  {
    family: 'template',
    path: 'sessions.0.segments.1.seconds',
    bad: (n) => randomInt(n, 3601, 9999),
  },
  {
    family: 'template',
    path: 'sessions.0.segments.1.seconds',
    bad: (n) => randomInt(n, 1, 3599) + 0.5,
  },
  { family: 'template', path: 'tests.0.week', bad: (n) => randomInt(n, -100, 0) },
  { family: 'template', path: 'tests.0.week', bad: (n) => randomInt(n, 105, 500) },
  { family: 'template', path: 'tests.0.week', bad: (n) => randomInt(n, 1, 103) + 0.5 },
  { family: 'template', path: 'tests.0.distance_m', bad: (n) => -randomFloat(n, 0.001, 1000) },
  {
    family: 'template',
    path: 'tests.0.distance_m',
    bad: (n) => 200000.001 + randomFloat(n, 0, 1000),
  },
  { family: 'template', path: 'sessions.0.segments.0.pace', bad: () => longString(51) },
  { family: 'template', path: 'phases.0.name', bad: () => longString(51) },
  { family: 'template', path: 'sessions.0.id', bad: () => longString(101) },
];

const PLAN_MUTATIONS: Mutation[] = [
  { family: 'plan', path: 'version', bad: (n) => randomInt(n, -1000, 0) },
  { family: 'plan', path: 'version', bad: (n) => randomInt(n, 1, 999) + 0.5 },
  { family: 'plan', path: 'templateId', bad: () => longString(101) },
  { family: 'plan', path: 'inputHash', bad: () => longString(129) },
  { family: 'plan', path: 'weeks.0.weekNo', bad: (n) => randomInt(n, -100, 0) },
  { family: 'plan', path: 'weeks.0.weekNo', bad: (n) => randomInt(n, 105, 500) },
  { family: 'plan', path: 'weeks.0.plannedKm', bad: (n) => -randomFloat(n, 0.001, 1000) },
  { family: 'plan', path: 'weeks.0.plannedKm', bad: (n) => 500.001 + randomFloat(n, 0, 1000) },
  { family: 'plan', path: 'weeks.0.sessions.0.weekNo', bad: (n) => randomInt(n, -100, 0) },
  { family: 'plan', path: 'weeks.0.sessions.0.weekNo', bad: (n) => randomInt(n, 105, 500) },
  {
    family: 'plan',
    path: 'weeks.0.sessions.0.plannedDistanceM',
    bad: (n) => -randomFloat(n, 0.001, 1000),
  },
  {
    family: 'plan',
    path: 'weeks.0.sessions.0.plannedDistanceM',
    bad: (n) => 200000.001 + randomFloat(n, 0, 1000),
  },
  {
    family: 'plan',
    path: 'weeks.0.sessions.0.targets.0.paceSecPerKm',
    bad: (n) => randomInt(n, -1000, 0),
  },
  {
    family: 'plan',
    path: 'weeks.0.sessions.0.targets.0.paceSecPerKm',
    bad: (n) => randomInt(n, 3601, 9999),
  },
  {
    family: 'plan',
    path: 'weeks.0.sessions.0.targets.0.paceSecPerKm',
    bad: (n) => randomInt(n, 1, 3599) + 0.5,
  },
  { family: 'plan', path: 'weeks.0.sessions.0.targets.0.label', bad: () => longString(51) },
  { family: 'plan', path: 'weeks.0.sessions.0.title', bad: () => longString(201) },
  { family: 'week', path: 'plannedKm', bad: (n) => 500.001 + randomFloat(n, 0, 1000) },
  { family: 'week', path: 'weekNo', bad: (n) => randomInt(n, 105, 500) },
  { family: 'session', path: 'weekNo', bad: (n) => randomInt(n, 105, 500) },
  { family: 'session', path: 'plannedDistanceM', bad: (n) => -randomFloat(n, 0.001, 1000) },
  { family: 'target', path: 'paceSecPerKm', bad: (n) => randomInt(n, 3601, 9999) },
  { family: 'target', path: 'label', bad: () => longString(51) },
];

describe('F05 property — 10,000 seeded out-of-range values are rejected on their field', () => {
  it('rejects every generated mutation and names the mutated field', { timeout: 120000 }, () => {
    const next = mulberry32(20260205);
    const mutations = [...TEMPLATE_MUTATIONS, ...PLAN_MUTATIONS];
    const failures: string[] = [];

    for (let index = 0; index < 10000; index += 1) {
      const mutation = mutations[randomInt(next, 0, mutations.length - 1)];
      const value = mutation.bad(next);
      const label = `${mutation.family}.${mutation.path}=${String(value)}`;

      let schema: Parseable;
      let input: unknown;
      if (mutation.family === 'template') {
        schema = templateSchema;
        input = withPath(template(), mutation.path, value);
      } else if (mutation.family === 'plan') {
        schema = planSchema;
        input = withPath(plan(), mutation.path, value);
      } else if (mutation.family === 'week') {
        schema = planWeekSchema;
        input = withPath(planWeek(), mutation.path, value);
      } else if (mutation.family === 'session') {
        schema = plannedSessionSchema;
        input = withPath(qualitySession(), mutation.path, value);
      } else {
        schema = plannedTargetSchema;
        input = withPath(plannedTarget(), mutation.path, value);
      }

      try {
        const paths = rejectPaths(schema, input, label);
        if (!paths.includes(mutation.path)) {
          failures.push(`${label} reported ${JSON.stringify(paths)}`);
        }
      } catch (error) {
        failures.push(error instanceof Error ? error.message : String(error));
      }

      if (failures.length > 0) {
        break;
      }
    }

    expect(failures).toEqual([]);
  });
});

describe('F05 property — 10,000 seeded unknown keys are rejected at every level', () => {
  const KNOWN_KEYS = new Set<string>([
    ...TEMPLATE_KEYS,
    ...PLAN_WEEK_KEYS,
    ...PLANNED_SESSION_KEYS,
    ...PLANNED_TARGET_KEYS,
    'schemaVersion',
    'distance_m',
    'min',
    'ideal',
    'max',
    'maxWeeklyIncreasePct',
    'allowLongRunShareAbove',
    'recoveryWeekEvery',
    'recoveryWeekFactor',
    'maxLongRunKm',
    'taperWeeks',
    'quality',
    'long',
    'strength',
    'name',
    'fraction',
    'startKm',
    'peakKm',
    'stepKm',
    'slot',
    'kind',
    'segments',
    'type',
    'distanceKm',
    'pace',
    'count',
    'seconds',
    'week',
    'label',
  ]);

  it(
    'rejects every generated unknown key on the parent path (DR-25 B)',
    { timeout: 120000 },
    () => {
      const next = mulberry32(20260206);
      const failures: string[] = [];

      for (let index = 0; index < 10000; index += 1) {
        let key = `extra_${randomInt(next, 0, 999999)}`;
        while (KNOWN_KEYS.has(key)) {
          key = `${key}_`;
        }
        const value = randomInt(next, 0, 100);
        const target = randomInt(next, 0, 14);

        try {
          if (target === 0) {
            expectUnrecognizedKey(
              templateSchema,
              { ...template(), [key]: value },
              key,
              '',
              `template root + ${key}`,
            );
          } else if (target === 1) {
            expectUnrecognizedKey(
              templateSchema,
              withPath(template(), `target.${key}`, value),
              key,
              'target',
              `template target + ${key}`,
            );
          } else if (target === 2) {
            expectUnrecognizedKey(
              templateSchema,
              withPath(template(), `weeks.${key}`, value),
              key,
              'weeks',
              `template weeks + ${key}`,
            );
          } else if (target === 3) {
            expectUnrecognizedKey(
              templateSchema,
              withPath(template(), `constraints.${key}`, value),
              key,
              'constraints',
              `template constraints + ${key}`,
            );
          } else if (target === 4) {
            expectUnrecognizedKey(
              templateSchema,
              withPath(template(), `weekPattern.${key}`, value),
              key,
              'weekPattern',
              `template weekPattern + ${key}`,
            );
          } else if (target === 5) {
            expectUnrecognizedKey(
              templateSchema,
              withPath(template(), `phases.0.${key}`, value),
              key,
              'phases.0',
              `template phase + ${key}`,
            );
          } else if (target === 6) {
            expectUnrecognizedKey(
              templateSchema,
              withPath(template(), `progression.long.${key}`, value),
              key,
              'progression.long',
              `template progression.long + ${key}`,
            );
          } else if (target === 7) {
            expectUnrecognizedKey(
              templateSchema,
              withPath(template(), `progression.quality.${key}`, value),
              key,
              'progression.quality',
              `template progression.quality + ${key}`,
            );
          } else if (target === 8) {
            expectUnrecognizedKey(
              templateSchema,
              withPath(template(), `sessions.0.${key}`, value),
              key,
              'sessions.0',
              `template session + ${key}`,
            );
          } else if (target === 9) {
            expectUnrecognizedKey(
              templateSchema,
              withPath(template(), `sessions.0.segments.0.${key}`, value),
              key,
              'sessions.0.segments.0',
              `template segment + ${key}`,
            );
          } else if (target === 10) {
            expectUnrecognizedKey(
              templateSchema,
              withPath(template(), `tests.0.${key}`, value),
              key,
              'tests.0',
              `template test + ${key}`,
            );
          } else if (target === 11) {
            expectUnrecognizedKey(
              planSchema,
              { ...plan(), [key]: value },
              key,
              '',
              `plan root + ${key}`,
            );
          } else if (target === 12) {
            expectUnrecognizedKey(
              planSchema,
              withPath(plan(), `weeks.0.${key}`, value),
              key,
              'weeks.0',
              `plan week + ${key}`,
            );
          } else if (target === 13) {
            expectUnrecognizedKey(
              planSchema,
              withPath(plan(), `weeks.0.sessions.0.${key}`, value),
              key,
              'weeks.0.sessions.0',
              `plan session + ${key}`,
            );
          } else {
            expectUnrecognizedKey(
              planSchema,
              withPath(plan(), `weeks.0.sessions.0.targets.0.${key}`, value),
              key,
              'weeks.0.sessions.0.targets.0',
              `plan target + ${key}`,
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

describe('F05 property — seeded in-range payloads round-trip unchanged', () => {
  it('parses 1,000 generated templates and returns the same data', { timeout: 120000 }, () => {
    const next = mulberry32(20260207);
    const failures: string[] = [];

    for (let index = 0; index < 1000; index += 1) {
      const input = randomTemplate(next);
      const result = templateSchema.safeParse(input);
      if (!result.success) {
        failures.push(
          `template ${index} rejected: ${JSON.stringify(
            result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.code}`),
          )}`,
        );
      } else if (stableStringify(result.data) !== stableStringify(input)) {
        failures.push(`template ${index} did not round-trip unchanged`);
      }
      if (failures.length > 0) {
        break;
      }
    }

    expect(failures).toEqual([]);
  });

  it('parses 500 generated plans and returns the same data', { timeout: 120000 }, () => {
    const next = mulberry32(20260208);
    const failures: string[] = [];

    for (let index = 0; index < 500; index += 1) {
      const input = randomPlan(next);
      const result = planSchema.safeParse(input);
      if (!result.success) {
        failures.push(
          `plan ${index} rejected: ${JSON.stringify(
            result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.code}`),
          )}`,
        );
      } else if (stableStringify(result.data) !== stableStringify(input)) {
        failures.push(`plan ${index} did not round-trip unchanged`);
      }
      if (failures.length > 0) {
        break;
      }
    }

    expect(failures).toEqual([]);
  });

  it('never mutates the seeds while generating and parsing', () => {
    const next = mulberry32(20260209);
    const templates = Array.from({ length: 20 }, () => randomTemplate(next));
    const plans = Array.from({ length: 20 }, () => randomPlan(next));
    const snapshot = JSON.stringify({ templates, plans });
    for (const value of templates) {
      templateSchema.safeParse(value);
    }
    for (const value of plans) {
      planSchema.safeParse(value);
    }
    expect(JSON.stringify({ templates, plans })).toBe(snapshot);
  });
});

describe('F05 property — array ceilings hold at scale', () => {
  it('accepts exactly the contracted ceilings and rejects one more', () => {
    const sessions = cloneSessions();
    expect(
      templateSchema.safeParse(template({ sessions: sessions.slice(0, 500) })).success,
      '500 sessions',
    ).toBe(true);
    expect(templateSchema.safeParse(template({ sessions })).success, '501 sessions').toBe(false);

    const segments = cloneSegments();
    expect(
      templateSchema.safeParse(withPath(template(), 'sessions.0.segments', segments.slice(0, 50)))
        .success,
      '50 segments',
    ).toBe(true);
    expect(
      templateSchema.safeParse(withPath(template(), 'sessions.0.segments', segments)).success,
      '51 segments',
    ).toBe(false);

    const weekSessions = Array.from({ length: 15 }, (_value, index) =>
      qualitySession({ id: ulidFor(index) }),
    );
    expect(
      planWeekSchema.safeParse(planWeek({ sessions: weekSessions.slice(0, 14) })).success,
      '14 sessions',
    ).toBe(true);
    expect(
      planWeekSchema.safeParse(planWeek({ sessions: weekSessions })).success,
      '15 sessions',
    ).toBe(false);

    const targets = Array.from({ length: 11 }, (_value, index) =>
      plannedTarget({ label: `t-${index}` }),
    );
    expect(
      plannedSessionSchema.safeParse(qualitySession({ targets: targets.slice(0, 10) })).success,
      '10 targets',
    ).toBe(true);
    expect(plannedSessionSchema.safeParse(qualitySession({ targets })).success, '11 targets').toBe(
      false,
    );

    const weeks = Array.from({ length: 105 }, (_value, index) =>
      planWeek({ weekNo: (index % 104) + 1 }),
    );
    expect(planSchema.safeParse(plan({ weeks: weeks.slice(0, 104) })).success, '104 weeks').toBe(
      true,
    );
    expect(planSchema.safeParse(plan({ weeks })).success, '105 weeks').toBe(false);
  });
});

/** 501 valid template sessions (clones of the §4.1 long session). */
function cloneSessions(): Array<Record<string, unknown>> {
  return Array.from({ length: 501 }, () => ({
    id: 'l-easy',
    phase: 'base',
    slot: 'long',
    kind: 'long',
    segments: [{ type: 'easy' }],
  }));
}

/** 51 valid template segments. */
function cloneSegments(): Array<Record<string, unknown>> {
  return Array.from({ length: 51 }, () => ({ type: 'easy', distanceKm: 1 }));
}
