import { describe, expect, it } from 'vitest';

import * as barrel from '../index';
import { TEMPLATE_SCHEMA_VERSION, type Template, templateSchema } from './template';

/** The build plan §4.1 example template, key for key (AC-F05-1). */
const CONSTRAINTS: Template['constraints'] = {
  maxWeeklyIncreasePct: 10,
  allowLongRunShareAbove: 0.6,
  recoveryWeekEvery: 4,
  recoveryWeekFactor: 0.7,
  maxLongRunKm: 30,
  taperWeeks: 3,
};

const WEEKS: Template['weeks'] = { min: 20, ideal: 30, max: 40 };

const WEEK_PATTERN: Template['weekPattern'] = {
  quality: 'sat',
  long: 'sun',
  strength: ['mon', 'wed', 'thu'],
};

const PHASES: Template['phases'] = [
  { name: 'base', fraction: 0.5 },
  { name: 'build', fraction: 0.35 },
  { name: 'peak', fraction: 0.1 },
  { name: 'taper', fraction: 0.05 },
];

const PROGRESSION: Template['progression'] = {
  long: { startKm: 'max(longestRecentRunKm + 1, 10)', peakKm: 30, stepKm: 1 },
  quality: { startKm: 6, peakKm: 14 },
};

const STRIDES_SESSION: Template['sessions'][number] = {
  id: 'q-base-strides',
  phase: 'base',
  slot: 'quality',
  kind: 'easy',
  segments: [
    { type: 'easy', distanceKm: 'fill' },
    { type: 'strides', count: 4, seconds: 20 },
  ],
};

const TEMPO_SESSION: Template['sessions'][number] = {
  id: 'q-base-tempo',
  phase: 'base',
  slot: 'quality',
  kind: 'quality',
  segments: [
    { type: 'warmup', distanceKm: 1.5, pace: 'easy_slow' },
    { type: 'tempo', distanceKm: 'progress', pace: 'threshold+5s' },
    { type: 'cooldown', distanceKm: 1.5, pace: 'easy_slow' },
  ],
};

const LONG_EASY_SESSION: Template['sessions'][number] = {
  id: 'l-easy',
  phase: 'base',
  slot: 'long',
  kind: 'long',
  segments: [{ type: 'easy', distanceKm: 'progress', pace: 'easy_slow' }],
};

const LONG_MP_SESSION: Template['sessions'][number] = {
  id: 'l-mp-finish',
  phase: 'peak',
  slot: 'long',
  kind: 'long',
  segments: [
    { type: 'easy', distanceKm: 'progress-8', pace: 'easy_slow' },
    { type: 'marathon', distanceKm: 8, pace: 'goal' },
  ],
};

const TESTS: NonNullable<Template['tests']> = [
  { week: 'fraction:0.55', kind: 'race', distance_m: 21097, label: 'Half marathon test' },
];

/** The §4.1 example: all four sessions, the expression start, the tokens and one test. */
const EXAMPLE_TEMPLATE: Template = {
  schemaVersion: 1,
  id: 'marathon-2day-v1',
  name: 'Marathon, 2 runs per week',
  author: 'owner',
  target: { distance_m: 42195 },
  runsPerWeek: 2,
  weeks: WEEKS,
  constraints: CONSTRAINTS,
  weekPattern: WEEK_PATTERN,
  phases: PHASES,
  progression: PROGRESSION,
  sessions: [STRIDES_SESSION, TEMPO_SESSION, LONG_EASY_SESSION, LONG_MP_SESSION],
  tests: TESTS,
};

/** A template without `author` and without `tests`, with a numeric start and no quality step. */
const MINIMAL_TEMPLATE: Template = {
  schemaVersion: 1,
  id: '5k-2day-v1',
  name: '5K, 2 runs per week',
  target: { distance_m: 5000 },
  runsPerWeek: 2,
  weeks: { min: 8, ideal: 10, max: 12 },
  constraints: CONSTRAINTS,
  weekPattern: { quality: 'tue', long: 'sat', strength: [] },
  phases: [{ name: 'base', fraction: 1 }],
  progression: {
    long: { startKm: 5, peakKm: 10, stepKm: 0.5 },
    quality: { startKm: 3, peakKm: 6 },
  },
  sessions: [STRIDES_SESSION],
};

/** One failing issue, flattened for assertions: path segments, message, unrecognized keys. */
interface Failure {
  readonly path: string[];
  readonly message: string;
  readonly keys: string[];
}

/** Parse `data` against `templateSchema`, assert the failure, and return every issue. */
function templateFailures(data: unknown): Failure[] {
  const result = templateSchema.safeParse(data);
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

function expectTemplateIssue(data: unknown, path: string[]): void {
  expect(templateFailures(data).map((failure) => failure.path)).toContainEqual(path);
}

/** An unknown key is reported on the object that carries it, naming the key in the message. */
function expectUnknownKey(failures: Failure[], parentPath: string[], key: string): void {
  const matches = failures.filter(
    (failure) => JSON.stringify(failure.path) === JSON.stringify(parentPath),
  );
  expect(
    matches.some((failure) => failure.keys.includes(key) && failure.message.includes(key)),
    `expected an unrecognized-key failure for ${key} at ${parentPath.join('.') || '<root>'}`,
  ).toBe(true);
}

function withConstraints(overrides: Record<string, unknown>): unknown {
  return { ...EXAMPLE_TEMPLATE, constraints: { ...CONSTRAINTS, ...overrides } };
}

function withWeeks(overrides: Record<string, unknown>): unknown {
  return { ...EXAMPLE_TEMPLATE, weeks: { ...WEEKS, ...overrides } };
}

function withWeekPattern(overrides: Record<string, unknown>): unknown {
  return { ...EXAMPLE_TEMPLATE, weekPattern: { ...WEEK_PATTERN, ...overrides } };
}

function withPhases(phases: unknown): unknown {
  return { ...EXAMPLE_TEMPLATE, phases };
}

function withPhase(overrides: Record<string, unknown>): unknown {
  return withPhases([{ ...PHASES[0], ...overrides }]);
}

function withLongProgression(overrides: Record<string, unknown>): unknown {
  return {
    ...EXAMPLE_TEMPLATE,
    progression: { ...PROGRESSION, long: { ...PROGRESSION.long, ...overrides } },
  };
}

function withQualityProgression(progression: Record<string, unknown>): unknown {
  return { ...EXAMPLE_TEMPLATE, progression: { ...PROGRESSION, quality: progression } };
}

function withSessions(sessions: unknown): unknown {
  return { ...EXAMPLE_TEMPLATE, sessions };
}

function withSession(overrides: Record<string, unknown>): unknown {
  return withSessions([{ ...STRIDES_SESSION, ...overrides }]);
}

function withSegments(segments: unknown): unknown {
  return withSessions([{ ...STRIDES_SESSION, segments }]);
}

function withSegment(segment: Record<string, unknown>): unknown {
  return withSegments([segment]);
}

function withTest(overrides: Record<string, unknown>): unknown {
  return { ...EXAMPLE_TEMPLATE, tests: [{ ...TESTS[0], ...overrides }] };
}

function withTarget(overrides: Record<string, unknown>): unknown {
  return { ...EXAMPLE_TEMPLATE, target: { distance_m: 42195, ...overrides } };
}

/** Build `count` valid sessions so only the array bound can fail. */
function buildSessions(count: number): unknown[] {
  return Array.from({ length: count }, (_unused, position) => ({
    ...STRIDES_SESSION,
    id: `session-${position + 1}`,
  }));
}

/** Build `count` valid segments so only the array bound can fail. */
function buildSegments(count: number): unknown[] {
  return Array.from({ length: count }, (_unused, position) => ({
    type: `segment-${position + 1}`,
    distanceKm: 'fill',
  }));
}

/** Build `count` valid phase entries. */
function buildPhases(count: number): unknown[] {
  return Array.from({ length: count }, (_unused, position) => ({
    name: `phase-${position + 1}`,
    fraction: 0.5,
  }));
}

/** Build `count` valid tests entries. */
function buildTests(count: number): unknown[] {
  return Array.from({ length: count }, (_unused, position) => ({
    ...TESTS[0],
    label: `Test ${position + 1}`,
  }));
}

describe('templateSchema — document shape (REQ-F05-1, AC-F05-1)', () => {
  it('exposes the TEMPLATE_SCHEMA_VERSION literal and the §4.1 keys, with no record envelope', () => {
    expect(TEMPLATE_SCHEMA_VERSION).toBe(1);
    expect(Object.keys(templateSchema.shape).sort()).toEqual([
      'author',
      'constraints',
      'id',
      'name',
      'phases',
      'progression',
      'runsPerWeek',
      'schemaVersion',
      'sessions',
      'target',
      'tests',
      'weekPattern',
      'weeks',
    ]);
    expect(Object.keys(templateSchema.shape)).not.toContain('createdAt');
    expect(Object.keys(templateSchema.shape)).not.toContain('updatedAt');
    expect(Object.keys(templateSchema.shape)).not.toContain('deletedAt');
  });

  it('parses the §4.1 example template unchanged, without evaluating any grammar', () => {
    const result = templateSchema.safeParse(EXAMPLE_TEMPLATE);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual(EXAMPLE_TEMPLATE);
      expect(result.data.progression.long.startKm).toBe('max(longestRecentRunKm + 1, 10)');
      expect(result.data.tests?.[0]?.week).toBe('fraction:0.55');
    }
  });

  it('keeps the token strings and the expression string as plain data', () => {
    const parsed = templateSchema.parse(EXAMPLE_TEMPLATE);
    const segments = parsed.sessions.flatMap((session) => session.segments);
    expect(segments.map((segment) => segment.distanceKm)).toContain('fill');
    expect(segments.map((segment) => segment.distanceKm)).toContain('progress');
    expect(segments.map((segment) => segment.distanceKm)).toContain('progress-8');
    expect(segments.map((segment) => segment.pace)).toContain('threshold+5s');
    expect(parsed.progression.quality).toEqual({ startKm: 6, peakKm: 14 });
  });

  it('parses a template without tests and without author', () => {
    const result = templateSchema.safeParse(MINIMAL_TEMPLATE);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data).toEqual(MINIMAL_TEMPLATE);
      expect('author' in result.data).toBe(false);
      expect('tests' in result.data).toBe(false);
      expect('stepKm' in result.data.progression.quality).toBe(false);
    }
  });

  it('accepts an empty tests array and an empty strength weekday list', () => {
    expect(templateSchema.safeParse({ ...EXAMPLE_TEMPLATE, tests: [] }).success).toBe(true);
    expect(templateSchema.safeParse(withWeekPattern({ strength: [] })).success).toBe(true);
  });

  it('accepts every weekday for quality, long and the strength list', () => {
    for (const day of ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']) {
      expect(templateSchema.safeParse(withWeekPattern({ quality: day })).success, day).toBe(true);
      expect(templateSchema.safeParse(withWeekPattern({ long: day })).success, day).toBe(true);
      expect(templateSchema.safeParse(withWeekPattern({ strength: [day] })).success, day).toBe(
        true,
      );
    }
    const allDays = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
    expect(templateSchema.safeParse(withWeekPattern({ strength: allDays })).success).toBe(true);
  });
});

describe('templateSchema — numeric and length boundaries (AC-F05-2)', () => {
  it('accepts runsPerWeek 1 and 14 and rejects 0 and 15', () => {
    for (const runsPerWeek of [1, 14]) {
      expect(templateSchema.safeParse({ ...EXAMPLE_TEMPLATE, runsPerWeek }).success).toBe(true);
    }
    for (const runsPerWeek of [0, 15, -1, 2.5, Number.NaN, '2']) {
      expectTemplateIssue({ ...EXAMPLE_TEMPLATE, runsPerWeek }, ['runsPerWeek']);
    }
  });

  it('accepts weeks min/ideal/max at 1 and 104 and rejects 0 and 105', () => {
    expect(withWeeks({ min: 1, ideal: 1, max: 1 })).toBeDefined();
    expect(templateSchema.safeParse(withWeeks({ min: 1, ideal: 1, max: 1 })).success).toBe(true);
    expect(templateSchema.safeParse(withWeeks({ min: 104, ideal: 104, max: 104 })).success).toBe(
      true,
    );
    for (const field of ['min', 'ideal', 'max']) {
      for (const value of [0, 105, 1.5]) {
        expectTemplateIssue(withWeeks({ [field]: value }), ['weeks', field]);
      }
    }
  });

  it('accepts the distance and volume bounds', () => {
    for (const distance_m of [0.5, 42195, 200000]) {
      expect(templateSchema.safeParse(withTarget({ distance_m })).success, String(distance_m)).toBe(
        true,
      );
    }
    for (const distance_m of [0, -1, 200000.01, Number.NaN, '42195']) {
      expectTemplateIssue(withTarget({ distance_m }), ['target', 'distance_m']);
    }
  });

  it('accepts the constraint bounds including taperWeeks 0', () => {
    expect(templateSchema.safeParse(withConstraints({ maxWeeklyIncreasePct: 0 })).success).toBe(
      true,
    );
    expect(templateSchema.safeParse(withConstraints({ maxWeeklyIncreasePct: 100 })).success).toBe(
      true,
    );
    expect(templateSchema.safeParse(withConstraints({ allowLongRunShareAbove: 0 })).success).toBe(
      true,
    );
    expect(templateSchema.safeParse(withConstraints({ allowLongRunShareAbove: 1 })).success).toBe(
      true,
    );
    expect(templateSchema.safeParse(withConstraints({ recoveryWeekEvery: 1 })).success).toBe(true);
    expect(templateSchema.safeParse(withConstraints({ recoveryWeekEvery: 12 })).success).toBe(true);
    expect(templateSchema.safeParse(withConstraints({ recoveryWeekFactor: 0 })).success).toBe(true);
    expect(templateSchema.safeParse(withConstraints({ recoveryWeekFactor: 1 })).success).toBe(true);
    expect(templateSchema.safeParse(withConstraints({ maxLongRunKm: 0 })).success).toBe(true);
    expect(templateSchema.safeParse(withConstraints({ maxLongRunKm: 200 })).success).toBe(true);
    expect(templateSchema.safeParse(withConstraints({ taperWeeks: 0 })).success).toBe(true);
    expect(templateSchema.safeParse(withConstraints({ taperWeeks: 16 })).success).toBe(true);
  });

  it('rejects out-of-range constraints on their own path', () => {
    for (const value of [-1, 100.01, Number.NaN]) {
      expectTemplateIssue(withConstraints({ maxWeeklyIncreasePct: value }), [
        'constraints',
        'maxWeeklyIncreasePct',
      ]);
    }
    for (const value of [-0.01, 1.01]) {
      expectTemplateIssue(withConstraints({ allowLongRunShareAbove: value }), [
        'constraints',
        'allowLongRunShareAbove',
      ]);
    }
    for (const value of [0, 13, 4.5]) {
      expectTemplateIssue(withConstraints({ recoveryWeekEvery: value }), [
        'constraints',
        'recoveryWeekEvery',
      ]);
    }
    for (const value of [-0.01, 1.01]) {
      expectTemplateIssue(withConstraints({ recoveryWeekFactor: value }), [
        'constraints',
        'recoveryWeekFactor',
      ]);
    }
    for (const value of [-1, 200.01]) {
      expectTemplateIssue(withConstraints({ maxLongRunKm: value }), [
        'constraints',
        'maxLongRunKm',
      ]);
    }
    for (const value of [-1, 17, 3.5]) {
      expectTemplateIssue(withConstraints({ taperWeeks: value }), ['constraints', 'taperWeeks']);
    }
  });

  it('accepts 1 and 20 phases with fractions 0 and 1 and rejects 0 and 21 phases', () => {
    expect(templateSchema.safeParse(withPhases(buildPhases(1))).success).toBe(true);
    expect(templateSchema.safeParse(withPhases(buildPhases(20))).success).toBe(true);
    expectTemplateIssue(withPhases([]), ['phases']);
    expectTemplateIssue(withPhases(buildPhases(21)), ['phases']);
    expect(templateSchema.safeParse(withPhase({ fraction: 0 })).success).toBe(true);
    expect(templateSchema.safeParse(withPhase({ fraction: 1 })).success).toBe(true);
    for (const fraction of [-0.01, 1.01, Number.NaN, '0.5']) {
      expectTemplateIssue(withPhase({ fraction }), ['phases', '0', 'fraction']);
    }
  });

  it('bounds the phase and session name strings', () => {
    expect(templateSchema.safeParse(withPhase({ name: 'b' })).success).toBe(true);
    expect(templateSchema.safeParse(withPhase({ name: 'b'.repeat(50) })).success).toBe(true);
    for (const name of ['', 'b'.repeat(51), 7, null]) {
      expectTemplateIssue(withPhase({ name }), ['phases', '0', 'name']);
    }
  });

  it('bounds the root id, name and author strings', () => {
    expect(templateSchema.safeParse({ ...EXAMPLE_TEMPLATE, id: 'i' }).success).toBe(true);
    expect(templateSchema.safeParse({ ...EXAMPLE_TEMPLATE, id: 'i'.repeat(100) }).success).toBe(
      true,
    );
    for (const id of ['', 'i'.repeat(101), 42, null]) {
      expectTemplateIssue({ ...EXAMPLE_TEMPLATE, id }, ['id']);
    }

    expect(templateSchema.safeParse({ ...EXAMPLE_TEMPLATE, name: 'n' }).success).toBe(true);
    expect(templateSchema.safeParse({ ...EXAMPLE_TEMPLATE, name: 'n'.repeat(200) }).success).toBe(
      true,
    );
    for (const name of ['', 'n'.repeat(501), 'n'.repeat(201), 42, null]) {
      expectTemplateIssue({ ...EXAMPLE_TEMPLATE, name }, ['name']);
    }

    expect(templateSchema.safeParse({ ...EXAMPLE_TEMPLATE, author: 'a' }).success).toBe(true);
    expect(templateSchema.safeParse({ ...EXAMPLE_TEMPLATE, author: 'a'.repeat(200) }).success).toBe(
      true,
    );
    for (const author of ['', 'a'.repeat(201), 42]) {
      expectTemplateIssue({ ...EXAMPLE_TEMPLATE, author }, ['author']);
    }
  });
});

describe('templateSchema — progression (REQ-F05-2)', () => {
  it('accepts a numeric or expression startKm and the km bounds', () => {
    for (const startKm of [0.5, 6, 200, 'a', 'x'.repeat(500), 'max(longestRecentRunKm + 1, 10)']) {
      expect(
        templateSchema.safeParse(withLongProgression({ startKm })).success,
        String(startKm),
      ).toBe(true);
    }
    for (const startKm of [0, -1, 200.01, '', 'x'.repeat(501), null, true]) {
      expectTemplateIssue(withLongProgression({ startKm }), ['progression', 'long', 'startKm']);
    }
  });

  it('accepts a numeric or expression startKm on the quality progression too', () => {
    expect(
      templateSchema.safeParse(withQualityProgression({ startKm: 3, peakKm: 6 })).success,
    ).toBe(true);
    expect(
      templateSchema.safeParse(withQualityProgression({ startKm: 'min(peakKm, 8)', peakKm: 8 }))
        .success,
    ).toBe(true);
    expectTemplateIssue(withQualityProgression({ startKm: 'x'.repeat(501), peakKm: 8 }), [
      'progression',
      'quality',
      'startKm',
    ]);
  });

  it('bounds peakKm and stepKm and keeps the quality stepKm optional', () => {
    expect(templateSchema.safeParse(withLongProgression({ peakKm: 0.5 })).success).toBe(true);
    expect(templateSchema.safeParse(withLongProgression({ peakKm: 200 })).success).toBe(true);
    for (const peakKm of [0, -1, 200.01, 'peak', null]) {
      expectTemplateIssue(withLongProgression({ peakKm }), ['progression', 'long', 'peakKm']);
    }
    expect(templateSchema.safeParse(withLongProgression({ stepKm: 0 })).success).toBe(true);
    expect(templateSchema.safeParse(withLongProgression({ stepKm: 1 })).success).toBe(true);
    for (const stepKm of [-1, 200.01, '1', null]) {
      expectTemplateIssue(withLongProgression({ stepKm }), ['progression', 'long', 'stepKm']);
    }
    expect(
      templateSchema.safeParse(withQualityProgression({ startKm: 3, peakKm: 6, stepKm: 0.5 }))
        .success,
    ).toBe(true);
  });
});

describe('templateSchema — segments (REQ-F05-2)', () => {
  it('accepts a segment with only a type and every optional field', () => {
    expect(templateSchema.safeParse(withSegment({ type: 'easy' })).success).toBe(true);
    const full = {
      type: 'tempo',
      distanceKm: 'progress',
      pace: 'threshold+5s',
      count: 4,
      seconds: 20,
    };
    expect(templateSchema.safeParse(withSegment(full)).success).toBe(true);
    expect(templateSchema.safeParse(withSegment({ type: 't'.repeat(50) })).success).toBe(true);
    expectTemplateIssue(withSegment({ type: '' }), ['sessions', '0', 'segments', '0', 'type']);
    expectTemplateIssue(withSegment({ type: 't'.repeat(51) }), [
      'sessions',
      '0',
      'segments',
      '0',
      'type',
    ]);
  });

  it('accepts distanceKm as a number > 0 <= 200 or as a token string 1-50', () => {
    for (const distanceKm of [0.5, 1.5, 8, 200]) {
      expect(
        templateSchema.safeParse(withSegment({ type: 'easy', distanceKm })).success,
        String(distanceKm),
      ).toBe(true);
    }
    for (const distanceKm of ['fill', 'progress', 'progress-8', 'd'.repeat(50)]) {
      expect(
        templateSchema.safeParse(withSegment({ type: 'easy', distanceKm })).success,
        distanceKm,
      ).toBe(true);
    }
    for (const distanceKm of [0, -1, 200.01, '', 'd'.repeat(51), null]) {
      expectTemplateIssue(withSegment({ type: 'easy', distanceKm }), [
        'sessions',
        '0',
        'segments',
        '0',
        'distanceKm',
      ]);
    }
  });

  it('bounds the pace token, count and seconds', () => {
    expect(
      templateSchema.safeParse(withSegment({ type: 'easy', pace: 'p'.repeat(50) })).success,
    ).toBe(true);
    for (const pace of ['', 'p'.repeat(51), 300, null]) {
      expectTemplateIssue(withSegment({ type: 'easy', pace }), [
        'sessions',
        '0',
        'segments',
        '0',
        'pace',
      ]);
    }
    for (const count of [1, 100]) {
      expect(templateSchema.safeParse(withSegment({ type: 'easy', count })).success).toBe(true);
    }
    for (const count of [0, 101, 1.5, '4', null]) {
      expectTemplateIssue(withSegment({ type: 'easy', count }), [
        'sessions',
        '0',
        'segments',
        '0',
        'count',
      ]);
    }
    for (const seconds of [1, 3600]) {
      expect(templateSchema.safeParse(withSegment({ type: 'easy', seconds })).success).toBe(true);
    }
    for (const seconds of [0, 3601, 1.5, '20', null]) {
      expectTemplateIssue(withSegment({ type: 'easy', seconds }), [
        'sessions',
        '0',
        'segments',
        '0',
        'seconds',
      ]);
    }
  });

  it('accepts 1 and 50 segments and rejects 0 and 51', () => {
    expect(templateSchema.safeParse(withSegments(buildSegments(1))).success).toBe(true);
    expect(templateSchema.safeParse(withSegments(buildSegments(50))).success).toBe(true);
    expectTemplateIssue(withSegments([]), ['sessions', '0', 'segments']);
    expectTemplateIssue(withSegments(buildSegments(51)), ['sessions', '0', 'segments']);
  });
});

describe('templateSchema — sessions and tests (REQ-F05-1)', () => {
  it('accepts the quality and long slots only', () => {
    for (const slot of ['quality', 'long']) {
      expect(templateSchema.safeParse(withSession({ slot })).success, slot).toBe(true);
    }
    for (const slot of ['strength', 'easy', 'QUALITY', '', null, 1]) {
      expectTemplateIssue(withSession({ slot }), ['sessions', '0', 'slot']);
    }
  });

  it('bounds the session id, phase, kind and the session array itself', () => {
    expect(templateSchema.safeParse(withSession({ id: 's' })).success).toBe(true);
    expect(templateSchema.safeParse(withSession({ id: 's'.repeat(100) })).success).toBe(true);
    for (const id of ['', 's'.repeat(101), 7]) {
      expectTemplateIssue(withSession({ id }), ['sessions', '0', 'id']);
    }
    expect(templateSchema.safeParse(withSession({ phase: 'p'.repeat(50) })).success).toBe(true);
    for (const phase of ['', 'p'.repeat(51), 7]) {
      expectTemplateIssue(withSession({ phase }), ['sessions', '0', 'phase']);
    }
    expect(templateSchema.safeParse(withSession({ kind: 'k'.repeat(50) })).success).toBe(true);
    for (const kind of ['', 'k'.repeat(51), 7]) {
      expectTemplateIssue(withSession({ kind }), ['sessions', '0', 'kind']);
    }
    expect(templateSchema.safeParse(withSessions(buildSessions(1))).success).toBe(true);
    expect(templateSchema.safeParse(withSessions(buildSessions(500))).success).toBe(true);
    expectTemplateIssue(withSessions([]), ['sessions']);
    expectTemplateIssue(withSessions(buildSessions(501)), ['sessions']);
  });

  it('accepts the tests entry with a numeric or string week and rejects out-of-range weeks', () => {
    const result = templateSchema.safeParse(EXAMPLE_TEMPLATE);
    expect(result.success).toBe(true);

    for (const week of [1, 52, 104, 'fraction:0.55', 'w'.repeat(50)]) {
      expect(templateSchema.safeParse(withTest({ week })).success, String(week)).toBe(true);
    }
    for (const week of [0, 105, 1.5, '', 'w'.repeat(51), null]) {
      expectTemplateIssue(withTest({ week }), ['tests', '0', 'week']);
    }
  });

  it('bounds the test kind, distance_m, label and the tests array', () => {
    expect(templateSchema.safeParse(withTest({ kind: 'k' })).success).toBe(true);
    expect(templateSchema.safeParse(withTest({ kind: 'k'.repeat(50) })).success).toBe(true);
    for (const kind of ['', 'k'.repeat(51), 7]) {
      expectTemplateIssue(withTest({ kind }), ['tests', '0', 'kind']);
    }
    expect(templateSchema.safeParse(withTest({ distance_m: 0.5 })).success).toBe(true);
    expect(templateSchema.safeParse(withTest({ distance_m: 200000 })).success).toBe(true);
    for (const distance_m of [0, -1, 200000.01, '21097']) {
      expectTemplateIssue(withTest({ distance_m }), ['tests', '0', 'distance_m']);
    }
    expect(templateSchema.safeParse(withTest({ label: 'L' })).success).toBe(true);
    expect(templateSchema.safeParse(withTest({ label: 'L'.repeat(200) })).success).toBe(true);
    for (const label of ['', 'L'.repeat(201), 7, null]) {
      expectTemplateIssue(withTest({ label }), ['tests', '0', 'label']);
    }
    expect(templateSchema.safeParse({ ...EXAMPLE_TEMPLATE, tests: buildTests(20) }).success).toBe(
      true,
    );
    expectTemplateIssue({ ...EXAMPLE_TEMPLATE, tests: buildTests(21) }, ['tests']);
  });
});

describe('templateSchema — rejected input tables (AC-F05-2)', () => {
  it('rejects schemaVersion other than 1', () => {
    for (const schemaVersion of [2, 0, '1', null]) {
      expectTemplateIssue({ ...EXAMPLE_TEMPLATE, schemaVersion }, ['schemaVersion']);
    }
  });

  it('rejects a missing target and a missing top-level field', () => {
    const { target, ...withoutTarget } = EXAMPLE_TEMPLATE;
    expect(target).toEqual({ distance_m: 42195 });
    expectTemplateIssue(withoutTarget, ['target']);

    const { schemaVersion, ...withoutSchemaVersion } = EXAMPLE_TEMPLATE;
    expect(schemaVersion).toBe(1);
    expectTemplateIssue(withoutSchemaVersion, ['schemaVersion']);

    const { id, ...withoutId } = EXAMPLE_TEMPLATE;
    expect(id).toBe('marathon-2day-v1');
    expectTemplateIssue(withoutId, ['id']);

    const { name, ...withoutName } = EXAMPLE_TEMPLATE;
    expect(name).toBe('Marathon, 2 runs per week');
    expectTemplateIssue(withoutName, ['name']);

    const { runsPerWeek, ...withoutRunsPerWeek } = EXAMPLE_TEMPLATE;
    expect(runsPerWeek).toBe(2);
    expectTemplateIssue(withoutRunsPerWeek, ['runsPerWeek']);

    const { weeks, ...withoutWeeks } = EXAMPLE_TEMPLATE;
    expect(weeks).toEqual(WEEKS);
    expectTemplateIssue(withoutWeeks, ['weeks']);

    const { weekPattern, ...withoutWeekPattern } = EXAMPLE_TEMPLATE;
    expect(weekPattern).toEqual(WEEK_PATTERN);
    expectTemplateIssue(withoutWeekPattern, ['weekPattern']);

    const { constraints, ...withoutConstraints } = EXAMPLE_TEMPLATE;
    expect(constraints).toEqual(CONSTRAINTS);
    expectTemplateIssue(withoutConstraints, ['constraints']);

    const { progression, ...withoutProgression } = EXAMPLE_TEMPLATE;
    expect(progression).toEqual(PROGRESSION);
    expectTemplateIssue(withoutProgression, ['progression']);

    const { sessions, ...withoutSessions } = EXAMPLE_TEMPLATE;
    expect(sessions).toHaveLength(4);
    expectTemplateIssue(withoutSessions, ['sessions']);

    const { taperWeeks, ...constraintsWithoutTaper } = CONSTRAINTS;
    expect(taperWeeks).toBe(3);
    expectTemplateIssue({ ...EXAMPLE_TEMPLATE, constraints: constraintsWithoutTaper }, [
      'constraints',
      'taperWeeks',
    ]);
  });

  it('rejects duplicate strength weekdays', () => {
    for (const strength of [
      ['mon', 'mon'],
      ['mon', 'wed', 'thu', 'wed'],
      ['sun', 'sun', 'sun'],
    ]) {
      const failures = templateFailures(withWeekPattern({ strength }));
      expect(failures.map((failure) => failure.path)).toContainEqual(['weekPattern', 'strength']);
      expect(
        failures.some((failure) => failure.message.includes('duplicate')),
        JSON.stringify(strength),
      ).toBe(true);
    }
  });

  it('rejects an unknown key at every level', () => {
    const rootFailures = templateFailures({ ...EXAMPLE_TEMPLATE, extra: true });
    expectUnknownKey(rootFailures, [], 'extra');

    expectUnknownKey(templateFailures(withConstraints({ extra: 1 })), ['constraints'], 'extra');

    expectUnknownKey(templateFailures(withWeeks({ extra: 1 })), ['weeks'], 'extra');

    expectUnknownKey(templateFailures(withTarget({ extra: 1 })), ['target'], 'extra');

    expectUnknownKey(templateFailures(withWeekPattern({ extra: 'mon' })), ['weekPattern'], 'extra');

    expectUnknownKey(templateFailures(withPhase({ extra: 1 })), ['phases', '0'], 'extra');

    expectUnknownKey(
      templateFailures(withLongProgression({ extra: 1 })),
      ['progression', 'long'],
      'extra',
    );

    expectUnknownKey(
      templateFailures(withQualityProgression({ startKm: 6, peakKm: 14, extra: 1 })),
      ['progression', 'quality'],
      'extra',
    );

    expectUnknownKey(templateFailures(withSession({ extra: 1 })), ['sessions', '0'], 'extra');

    expectUnknownKey(
      templateFailures(withSegment({ type: 'easy', extra: 1 })),
      ['sessions', '0', 'segments', '0'],
      'extra',
    );

    expectUnknownKey(templateFailures(withTest({ extra: 1 })), ['tests', '0'], 'extra');
  });

  it('fails safeParse without throwing for non-object input', () => {
    for (const value of [null, undefined, 42, 'template', true, [], [EXAMPLE_TEMPLATE]]) {
      expect(() => templateSchema.safeParse(value)).not.toThrow();
      expect(templateSchema.safeParse(value).success, String(value)).toBe(false);
    }
    expect(() => templateSchema.safeParse({})).not.toThrow();
    expect(templateSchema.safeParse({}).success).toBe(false);
  });

  it('fails one nested 501-character string wherever it appears', () => {
    const long = 'x'.repeat(501);
    const cases: unknown[] = [
      { ...EXAMPLE_TEMPLATE, name: long },
      { ...EXAMPLE_TEMPLATE, id: long },
      { ...EXAMPLE_TEMPLATE, author: long },
      withPhase({ name: long }),
      withLongProgression({ startKm: long }),
      withSession({ id: long }),
      withSession({ phase: long }),
      withSegment({ type: 'easy', distanceKm: long }),
      withSegment({ type: 'easy', pace: long }),
      withTest({ label: long }),
      withTest({ week: long }),
    ];
    for (const data of cases) {
      const result = templateSchema.safeParse(data);
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.issues.length).toBeGreaterThan(0);
      }
    }
  });

  it('reports every failing field in one pass', () => {
    const failures = templateFailures({
      ...EXAMPLE_TEMPLATE,
      runsPerWeek: 0,
      target: { distance_m: -5 },
      phases: [],
    });
    const paths = failures.map((failure) => failure.path);
    expect(paths).toContainEqual(['runsPerWeek']);
    expect(paths).toContainEqual(['target', 'distance_m']);
    expect(paths).toContainEqual(['phases']);
  });
});

describe('templateSchema — untrusted strings stay data (REQ-F05-3)', () => {
  it('accepts eval-like and HTML strings verbatim in every string position', () => {
    const payloads = [
      "eval('1+1')",
      '${process.exit()}',
      '<script>alert(1)</script>',
      'Function("return 1")()',
      '"><img src=x onerror=alert(1)>',
    ];

    for (const payload of payloads) {
      const data = {
        ...EXAMPLE_TEMPLATE,
        name: payload,
        author: payload,
        progression: { ...PROGRESSION, long: { ...PROGRESSION.long, startKm: payload } },
        sessions: [
          {
            ...STRIDES_SESSION,
            kind: payload,
            segments: [{ type: 'easy', pace: payload }],
          },
        ],
        tests: [{ ...TESTS[0], label: payload }],
      };
      const result = templateSchema.safeParse(data);
      expect(result.success, payload).toBe(true);
      if (result.success) {
        expect(result.data.name).toBe(payload);
        expect(result.data.author).toBe(payload);
        expect(result.data.progression.long.startKm).toBe(payload);
        expect(result.data.sessions[0]?.kind).toBe(payload);
        expect(result.data.sessions[0]?.segments[0]?.pace).toBe(payload);
        expect(result.data.tests?.[0]?.label).toBe(payload);
      }
    }
  });
});

describe('@coach/shared barrel — F05 template exports (REQ-F05-8)', () => {
  it('re-exports TEMPLATE_SCHEMA_VERSION and templateSchema as the exact module bindings', () => {
    expect(barrel.TEMPLATE_SCHEMA_VERSION).toBe(TEMPLATE_SCHEMA_VERSION);
    expect(barrel.templateSchema).toBe(templateSchema);
  });

  it('validates a template through the barrel', () => {
    const result = barrel.templateSchema.safeParse(MINIMAL_TEMPLATE);
    expect(result.success).toBe(true);
  });
});
