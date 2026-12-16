/**
 * F05 — `Template` document acceptance tests (REQ-F05-1, REQ-F05-2, REQ-F05-3,
 * AC-F05-1, AC-F05-2, AC-F05-3, AC-F05-9).
 *
 * Written from the feature card and `COACH_APP_BUILD_PLAN_V2.md` §4.1 before
 * reading the implementation: every vector below is derived from the card's
 * field table and bounds, not from the module under test.
 */
import { describe, expect, it } from 'vitest';

import {
  TEMPLATE_SCHEMA_VERSION,
  templateSchema,
} from '../../../packages/shared/src/domain/template';
import {
  PAYLOADS,
  SPEC_TEMPLATE,
  TEMPLATE_KEYS,
  clone,
  expectAccepts,
  expectIssueAtPath,
  expectUnrecognizedKey,
  issuesOf,
  longString,
  minimalTemplate,
  rejectPaths,
  stableStringify,
  template,
  withPath,
  withoutPath,
} from './f05-fixtures';

/** Helper: assert a `null`/`{}`/`[]`-style input fails without throwing. */
function expectFailsWithoutThrowing(value: unknown, label: string): void {
  let result: { success: boolean } | undefined;
  expect(() => {
    result = templateSchema.safeParse(value);
  }, `${label} must not throw`).not.toThrow();
  expect(result?.success, `${label} must be rejected`).toBe(false);
}

describe('REQ-F05-1 — the template is a versioned document, not a stored record', () => {
  it('exports TEMPLATE_SCHEMA_VERSION === 1', () => {
    expect(TEMPLATE_SCHEMA_VERSION).toBe(1);
  });

  it('declares exactly the §4.1 keys (13) and no envelope timestamps', () => {
    expect(Object.keys(templateSchema.shape).sort()).toEqual([...TEMPLATE_KEYS]);
    for (const envelopeKey of ['createdAt', 'updatedAt', 'deletedAt']) {
      expect(envelopeKey in templateSchema.shape, envelopeKey).toBe(false);
    }
    expect('id' in templateSchema.shape).toBe(true);
    expect('schemaVersion' in templateSchema.shape).toBe(true);
  });
});

describe('AC-F05-1 — the §4.1 example parses without grammar evaluation', () => {
  it('parses the full example (four sessions, tests entry, expression and token strings)', () => {
    const result = templateSchema.safeParse(clone(SPEC_TEMPLATE));
    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }
    // Every token is data: it comes back byte-identical, never interpreted.
    expect(stableStringify(result.data)).toBe(stableStringify(SPEC_TEMPLATE));
    const sessions = (result.data as { sessions: Array<{ segments: unknown[] }> }).sessions;
    expect(sessions).toHaveLength(4);
    const quality = (result.data as { progression: { long: { startKm: unknown } } }).progression;
    expect(quality.long.startKm).toBe('max(longestRecentRunKm + 1, 10)');
    expect(typeof quality.long.startKm).toBe('string');
    const testEntry = (result.data as { tests: Array<{ week: unknown }> }).tests[0];
    expect(testEntry.week).toBe('fraction:0.55');
    const tempo = sessions[1] as { segments: Array<{ distanceKm?: unknown; pace?: unknown }> };
    expect(tempo.segments[1].distanceKm).toBe('progress');
    expect(tempo.segments[1].pace).toBe('threshold+5s');
  });

  it('parses a template without `tests` and without `author` (keys absent, not undefined)', () => {
    const value = minimalTemplate();
    const result = templateSchema.safeParse(value);
    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }
    const data = result.data as Record<string, unknown>;
    expect('tests' in data).toBe(false);
    expect('author' in data).toBe(false);
    expect(
      (
        (data.progression as { quality: Record<string, unknown> }).quality as Record<
          string,
          unknown
        >
      ).stepKm === undefined,
    ).toBe(true);
  });

  it('accepts the §4.1 example plus one session per documented slot and pace token', () => {
    expectAccepts(templateSchema, template(), '§4.1 example');
    expectAccepts(templateSchema, minimalTemplate(), 'minimal template');
    // distanceKm token forms from the spec: number, fill, progress, progress-<N>.
    for (const distanceKm of [3, 1.5, 200, 'fill', 'progress', 'progress-8', longString(50)]) {
      const value = withPath(template(), 'sessions.0.segments.0.distanceKm', distanceKm);
      expectAccepts(templateSchema, value, `segment distanceKm ${String(distanceKm)}`);
    }
    // Pace tokens are plain strings here; the grammar belongs to Phase 4.
    for (const pace of [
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
      longString(50),
    ]) {
      const value = withPath(template(), 'sessions.2.segments.0.pace', pace);
      expectAccepts(templateSchema, value, `segment pace ${pace}`);
    }
  });
});

describe('REQ-F05-3 — structure only: grammar, fractions and cross-references are Phase 4', () => {
  it('accepts phase cross-references and fraction sums it does not check', () => {
    expectAccepts(
      templateSchema,
      withPath(template(), 'sessions.0.phase', 'not-a-declared-phase'),
      'session phase not declared in phases[]',
    );
    expectAccepts(
      templateSchema,
      template({
        phases: [
          { name: 'base', fraction: 0.1 },
          { name: 'build', fraction: 0.1 },
        ],
      }),
      'fractions that do not sum to 1',
    );
  });

  it('accepts pace and distance tokens outside the documented grammar as plain strings', () => {
    const value = withPath(
      withPath(template(), 'sessions.1.segments.1.pace', 'not-a-pace-token'),
      'sessions.1.segments.1.distanceKm',
      'not-a-distance-token',
    );
    expectAccepts(templateSchema, value, 'unknown pace and distance tokens');
  });
});

describe('AC-F05-2 — rejection table (bounds, types, missing fields, duplicates)', () => {
  const twentyOnePhases = Array.from({ length: 21 }, () => ({ name: 'base', fraction: 0.1 }));
  const twentyTests = Array.from({ length: 20 }, (_value, index) => ({
    week: (index % 104) + 1,
    kind: 'race',
    distance_m: 5000,
    label: `test ${index}`,
  }));
  const session = clone(SPEC_TEMPLATE.sessions[2]) as unknown as Record<string, unknown>;
  const segment = { type: 'easy', distanceKm: 1 };

  interface Vector {
    label: string;
    value: unknown;
    path: string;
  }

  const vectors: Vector[] = [
    // schemaVersion literal
    { label: 'schemaVersion 2', value: template({ schemaVersion: 2 }), path: 'schemaVersion' },
    { label: 'schemaVersion 0', value: template({ schemaVersion: 0 }), path: 'schemaVersion' },
    { label: 'schemaVersion "1"', value: template({ schemaVersion: '1' }), path: 'schemaVersion' },
    // missing required root keys
    { label: 'missing target', value: withoutPath(template(), 'target'), path: 'target' },
    {
      label: 'missing schemaVersion',
      value: withoutPath(template(), 'schemaVersion'),
      path: 'schemaVersion',
    },
    { label: 'missing id', value: withoutPath(template(), 'id'), path: 'id' },
    { label: 'missing name', value: withoutPath(template(), 'name'), path: 'name' },
    {
      label: 'missing runsPerWeek',
      value: withoutPath(template(), 'runsPerWeek'),
      path: 'runsPerWeek',
    },
    { label: 'missing weeks', value: withoutPath(template(), 'weeks'), path: 'weeks' },
    {
      label: 'missing constraints',
      value: withoutPath(template(), 'constraints'),
      path: 'constraints',
    },
    {
      label: 'missing weekPattern',
      value: withoutPath(template(), 'weekPattern'),
      path: 'weekPattern',
    },
    { label: 'missing phases', value: withoutPath(template(), 'phases'), path: 'phases' },
    {
      label: 'missing progression',
      value: withoutPath(template(), 'progression'),
      path: 'progression',
    },
    { label: 'missing sessions', value: withoutPath(template(), 'sessions'), path: 'sessions' },
    {
      label: 'missing constraints.taperWeeks',
      value: withoutPath(template(), 'constraints.taperWeeks'),
      path: 'constraints.taperWeeks',
    },
    // runsPerWeek integer 1-14
    { label: 'runsPerWeek 0', value: template({ runsPerWeek: 0 }), path: 'runsPerWeek' },
    { label: 'runsPerWeek 15', value: template({ runsPerWeek: 15 }), path: 'runsPerWeek' },
    { label: 'runsPerWeek 2.5', value: template({ runsPerWeek: 2.5 }), path: 'runsPerWeek' },
    { label: 'runsPerWeek -1', value: template({ runsPerWeek: -1 }), path: 'runsPerWeek' },
    { label: 'runsPerWeek "2"', value: template({ runsPerWeek: '2' }), path: 'runsPerWeek' },
    // target.distance_m (> 0, <= 200000)
    {
      label: 'target.distance_m 0',
      value: withPath(template(), 'target.distance_m', 0),
      path: 'target.distance_m',
    },
    {
      label: 'target.distance_m -1',
      value: withPath(template(), 'target.distance_m', -1),
      path: 'target.distance_m',
    },
    {
      label: 'target.distance_m 200000.01',
      value: withPath(template(), 'target.distance_m', 200000.01),
      path: 'target.distance_m',
    },
    {
      label: 'target.distance_m NaN',
      value: withPath(template(), 'target.distance_m', Number.NaN),
      path: 'target.distance_m',
    },
    {
      label: 'target.distance_m "42195"',
      value: withPath(template(), 'target.distance_m', '42195'),
      path: 'target.distance_m',
    },
    // weeks.{min,ideal,max} integers 1-104
    ...(['min', 'ideal', 'max'] as const).flatMap((key) => [
      {
        label: `weeks.${key} 0`,
        value: withPath(template(), `weeks.${key}`, 0),
        path: `weeks.${key}`,
      },
      {
        label: `weeks.${key} 105`,
        value: withPath(template(), `weeks.${key}`, 105),
        path: `weeks.${key}`,
      },
      {
        label: `weeks.${key} 1.5`,
        value: withPath(template(), `weeks.${key}`, 1.5),
        path: `weeks.${key}`,
      },
    ]),
    // constraints bounds
    {
      label: 'maxWeeklyIncreasePct -1',
      value: withPath(template(), 'constraints.maxWeeklyIncreasePct', -1),
      path: 'constraints.maxWeeklyIncreasePct',
    },
    {
      label: 'maxWeeklyIncreasePct 100.01',
      value: withPath(template(), 'constraints.maxWeeklyIncreasePct', 100.01),
      path: 'constraints.maxWeeklyIncreasePct',
    },
    {
      label: 'allowLongRunShareAbove -0.01',
      value: withPath(template(), 'constraints.allowLongRunShareAbove', -0.01),
      path: 'constraints.allowLongRunShareAbove',
    },
    {
      label: 'allowLongRunShareAbove 1.01',
      value: withPath(template(), 'constraints.allowLongRunShareAbove', 1.01),
      path: 'constraints.allowLongRunShareAbove',
    },
    {
      label: 'recoveryWeekEvery 0',
      value: withPath(template(), 'constraints.recoveryWeekEvery', 0),
      path: 'constraints.recoveryWeekEvery',
    },
    {
      label: 'recoveryWeekEvery 13',
      value: withPath(template(), 'constraints.recoveryWeekEvery', 13),
      path: 'constraints.recoveryWeekEvery',
    },
    {
      label: 'recoveryWeekEvery 1.5',
      value: withPath(template(), 'constraints.recoveryWeekEvery', 1.5),
      path: 'constraints.recoveryWeekEvery',
    },
    {
      label: 'recoveryWeekFactor -0.1',
      value: withPath(template(), 'constraints.recoveryWeekFactor', -0.1),
      path: 'constraints.recoveryWeekFactor',
    },
    {
      label: 'recoveryWeekFactor 1.1',
      value: withPath(template(), 'constraints.recoveryWeekFactor', 1.1),
      path: 'constraints.recoveryWeekFactor',
    },
    {
      label: 'maxLongRunKm -1',
      value: withPath(template(), 'constraints.maxLongRunKm', -1),
      path: 'constraints.maxLongRunKm',
    },
    {
      label: 'maxLongRunKm 200.01',
      value: withPath(template(), 'constraints.maxLongRunKm', 200.01),
      path: 'constraints.maxLongRunKm',
    },
    {
      label: 'taperWeeks -1',
      value: withPath(template(), 'constraints.taperWeeks', -1),
      path: 'constraints.taperWeeks',
    },
    {
      label: 'taperWeeks 17',
      value: withPath(template(), 'constraints.taperWeeks', 17),
      path: 'constraints.taperWeeks',
    },
    {
      label: 'taperWeeks 1.5',
      value: withPath(template(), 'constraints.taperWeeks', 1.5),
      path: 'constraints.taperWeeks',
    },
    // weekPattern
    {
      label: 'quality "sunday"',
      value: withPath(template(), 'weekPattern.quality', 'sunday'),
      path: 'weekPattern.quality',
    },
    {
      label: 'quality "Sat"',
      value: withPath(template(), 'weekPattern.quality', 'Sat'),
      path: 'weekPattern.quality',
    },
    {
      label: 'long "MON"',
      value: withPath(template(), 'weekPattern.long', 'MON'),
      path: 'weekPattern.long',
    },
    {
      label: 'strength duplicates',
      value: withPath(template(), 'weekPattern.strength', ['mon', 'mon']),
      path: 'weekPattern.strength',
    },
    {
      label: 'strength 4 days with a duplicate',
      value: withPath(template(), 'weekPattern.strength', ['mon', 'wed', 'thu', 'wed']),
      path: 'weekPattern.strength',
    },
    {
      label: 'strength 8 days',
      value: withPath(template(), 'weekPattern.strength', [
        'mon',
        'tue',
        'wed',
        'thu',
        'fri',
        'sat',
        'sun',
        'mon',
      ]),
      path: 'weekPattern.strength',
    },
    {
      label: 'strength "mon" (not an array)',
      value: withPath(template(), 'weekPattern.strength', 'mon'),
      path: 'weekPattern.strength',
    },
    // phases
    { label: 'phases []', value: template({ phases: [] }), path: 'phases' },
    { label: 'phases 21 entries', value: template({ phases: twentyOnePhases }), path: 'phases' },
    {
      label: 'fraction -0.01',
      value: withPath(template(), 'phases.0.fraction', -0.01),
      path: 'phases.0.fraction',
    },
    {
      label: 'fraction 1.01',
      value: withPath(template(), 'phases.0.fraction', 1.01),
      path: 'phases.0.fraction',
    },
    {
      label: 'fraction "0.5"',
      value: withPath(template(), 'phases.0.fraction', '0.5'),
      path: 'phases.0.fraction',
    },
    {
      label: 'phase name ""',
      value: withPath(template(), 'phases.0.name', ''),
      path: 'phases.0.name',
    },
    {
      label: 'phase name 51 chars',
      value: withPath(template(), 'phases.0.name', longString(51)),
      path: 'phases.0.name',
    },
    // progression starts
    {
      label: 'long.startKm 0',
      value: withPath(template(), 'progression.long.startKm', 0),
      path: 'progression.long.startKm',
    },
    {
      label: 'long.startKm -1',
      value: withPath(template(), 'progression.long.startKm', -1),
      path: 'progression.long.startKm',
    },
    {
      label: 'long.startKm 200.01',
      value: withPath(template(), 'progression.long.startKm', 200.01),
      path: 'progression.long.startKm',
    },
    {
      label: 'long.startKm ""',
      value: withPath(template(), 'progression.long.startKm', ''),
      path: 'progression.long.startKm',
    },
    {
      label: 'long.startKm 501 chars',
      value: withPath(template(), 'progression.long.startKm', longString(501)),
      path: 'progression.long.startKm',
    },
    {
      label: 'long.startKm null',
      value: withPath(template(), 'progression.long.startKm', null),
      path: 'progression.long.startKm',
    },
    {
      label: 'quality.startKm 0',
      value: withPath(template(), 'progression.quality.startKm', 0),
      path: 'progression.quality.startKm',
    },
    {
      label: 'quality.startKm 501 chars',
      value: withPath(template(), 'progression.quality.startKm', longString(501)),
      path: 'progression.quality.startKm',
    },
    {
      label: 'long.peakKm "peak"',
      value: withPath(template(), 'progression.long.peakKm', 'peak'),
      path: 'progression.long.peakKm',
    },
    {
      label: 'long.stepKm "1"',
      value: withPath(template(), 'progression.long.stepKm', '1'),
      path: 'progression.long.stepKm',
    },
    // sessions
    { label: 'sessions []', value: template({ sessions: [] }), path: 'sessions' },
    {
      label: 'sessions 501 entries',
      value: template({ sessions: Array.from({ length: 501 }, () => clone(session)) }),
      path: 'sessions',
    },
    {
      label: 'session slot "strength"',
      value: withPath(template(), 'sessions.0.slot', 'strength'),
      path: 'sessions.0.slot',
    },
    {
      label: 'session slot "easy"',
      value: withPath(template(), 'sessions.0.slot', 'easy'),
      path: 'sessions.0.slot',
    },
    {
      label: 'session slot "QUALITY"',
      value: withPath(template(), 'sessions.0.slot', 'QUALITY'),
      path: 'sessions.0.slot',
    },
    {
      label: 'session id ""',
      value: withPath(template(), 'sessions.0.id', ''),
      path: 'sessions.0.id',
    },
    {
      label: 'session id 101 chars',
      value: withPath(template(), 'sessions.0.id', longString(101)),
      path: 'sessions.0.id',
    },
    {
      label: 'session phase ""',
      value: withPath(template(), 'sessions.0.phase', ''),
      path: 'sessions.0.phase',
    },
    {
      label: 'session phase 51 chars',
      value: withPath(template(), 'sessions.0.phase', longString(51)),
      path: 'sessions.0.phase',
    },
    {
      label: 'session kind ""',
      value: withPath(template(), 'sessions.0.kind', ''),
      path: 'sessions.0.kind',
    },
    {
      label: 'session kind 51 chars',
      value: withPath(template(), 'sessions.0.kind', longString(51)),
      path: 'sessions.0.kind',
    },
    {
      label: 'segments []',
      value: withPath(template(), 'sessions.0.segments', []),
      path: 'sessions.0.segments',
    },
    {
      label: 'segments 51 entries',
      value: withPath(
        template(),
        'sessions.0.segments',
        Array.from({ length: 51 }, () => clone(segment)),
      ),
      path: 'sessions.0.segments',
    },
    {
      label: 'segment type ""',
      value: withPath(template(), 'sessions.0.segments.0.type', ''),
      path: 'sessions.0.segments.0.type',
    },
    {
      label: 'segment type 51 chars',
      value: withPath(template(), 'sessions.0.segments.0.type', longString(51)),
      path: 'sessions.0.segments.0.type',
    },
    {
      label: 'segment distanceKm 0',
      value: withPath(template(), 'sessions.0.segments.0.distanceKm', 0),
      path: 'sessions.0.segments.0.distanceKm',
    },
    {
      label: 'segment distanceKm -1',
      value: withPath(template(), 'sessions.0.segments.0.distanceKm', -1),
      path: 'sessions.0.segments.0.distanceKm',
    },
    {
      label: 'segment distanceKm 200.01',
      value: withPath(template(), 'sessions.0.segments.0.distanceKm', 200.01),
      path: 'sessions.0.segments.0.distanceKm',
    },
    {
      label: 'segment distanceKm ""',
      value: withPath(template(), 'sessions.0.segments.0.distanceKm', ''),
      path: 'sessions.0.segments.0.distanceKm',
    },
    {
      label: 'segment distanceKm 51 chars',
      value: withPath(template(), 'sessions.0.segments.0.distanceKm', longString(51)),
      path: 'sessions.0.segments.0.distanceKm',
    },
    {
      label: 'segment distanceKm null',
      value: withPath(template(), 'sessions.0.segments.0.distanceKm', null),
      path: 'sessions.0.segments.0.distanceKm',
    },
    {
      label: 'segment pace ""',
      value: withPath(template(), 'sessions.1.segments.1.pace', ''),
      path: 'sessions.1.segments.1.pace',
    },
    {
      label: 'segment pace 51 chars',
      value: withPath(template(), 'sessions.1.segments.1.pace', longString(51)),
      path: 'sessions.1.segments.1.pace',
    },
    {
      label: 'segment count 0',
      value: withPath(template(), 'sessions.0.segments.1.count', 0),
      path: 'sessions.0.segments.1.count',
    },
    {
      label: 'segment count 101',
      value: withPath(template(), 'sessions.0.segments.1.count', 101),
      path: 'sessions.0.segments.1.count',
    },
    {
      label: 'segment count 1.5',
      value: withPath(template(), 'sessions.0.segments.1.count', 1.5),
      path: 'sessions.0.segments.1.count',
    },
    {
      label: 'segment count "4"',
      value: withPath(template(), 'sessions.0.segments.1.count', '4'),
      path: 'sessions.0.segments.1.count',
    },
    {
      label: 'segment count null',
      value: withPath(template(), 'sessions.0.segments.1.count', null),
      path: 'sessions.0.segments.1.count',
    },
    {
      label: 'segment seconds 0',
      value: withPath(template(), 'sessions.0.segments.1.seconds', 0),
      path: 'sessions.0.segments.1.seconds',
    },
    {
      label: 'segment seconds 3601',
      value: withPath(template(), 'sessions.0.segments.1.seconds', 3601),
      path: 'sessions.0.segments.1.seconds',
    },
    {
      label: 'segment seconds 1.5',
      value: withPath(template(), 'sessions.0.segments.1.seconds', 1.5),
      path: 'sessions.0.segments.1.seconds',
    },
    {
      label: 'segment seconds "20"',
      value: withPath(template(), 'sessions.0.segments.1.seconds', '20'),
      path: 'sessions.0.segments.1.seconds',
    },
    {
      label: 'segment seconds null',
      value: withPath(template(), 'sessions.0.segments.1.seconds', null),
      path: 'sessions.0.segments.1.seconds',
    },
    // tests
    {
      label: 'tests 21 entries',
      value: template({ tests: [...twentyTests, twentyTests[0]] }),
      path: 'tests',
    },
    { label: 'test week 0', value: withPath(template(), 'tests.0.week', 0), path: 'tests.0.week' },
    {
      label: 'test week 105',
      value: withPath(template(), 'tests.0.week', 105),
      path: 'tests.0.week',
    },
    {
      label: 'test week 1.5',
      value: withPath(template(), 'tests.0.week', 1.5),
      path: 'tests.0.week',
    },
    {
      label: 'test week ""',
      value: withPath(template(), 'tests.0.week', ''),
      path: 'tests.0.week',
    },
    {
      label: 'test week 51 chars',
      value: withPath(template(), 'tests.0.week', longString(51)),
      path: 'tests.0.week',
    },
    {
      label: 'test week null',
      value: withPath(template(), 'tests.0.week', null),
      path: 'tests.0.week',
    },
    {
      label: 'test kind ""',
      value: withPath(template(), 'tests.0.kind', ''),
      path: 'tests.0.kind',
    },
    {
      label: 'test distance_m 0',
      value: withPath(template(), 'tests.0.distance_m', 0),
      path: 'tests.0.distance_m',
    },
    {
      label: 'test distance_m 200000.01',
      value: withPath(template(), 'tests.0.distance_m', 200000.01),
      path: 'tests.0.distance_m',
    },
    {
      label: 'test label ""',
      value: withPath(template(), 'tests.0.label', ''),
      path: 'tests.0.label',
    },
    {
      label: 'test label 201 chars',
      value: withPath(template(), 'tests.0.label', longString(201)),
      path: 'tests.0.label',
    },
    // string ceilings named by the card (AC-F05-2)
    { label: 'name 501 chars', value: template({ name: longString(501) }), path: 'name' },
    { label: 'name 201 chars', value: template({ name: longString(201) }), path: 'name' },
    { label: 'name ""', value: template({ name: '' }), path: 'name' },
    { label: 'id ""', value: template({ id: '' }), path: 'id' },
    { label: 'id 101 chars', value: template({ id: longString(101) }), path: 'id' },
    { label: 'author ""', value: template({ author: '' }), path: 'author' },
    { label: 'author 201 chars', value: template({ author: longString(201) }), path: 'author' },
  ];

  it.each(vectors)('rejects $label on $path', ({ value, path, label }) => {
    expectIssueAtPath(templateSchema, value, path, label);
  });

  it('covers the AC-F05-2 vectors (unknown keys, duplicates, schemaVersion, ceilings)', () => {
    const labels = vectors.map((vector) => vector.label);
    for (const required of [
      'schemaVersion 2',
      'missing target',
      'runsPerWeek 0',
      'runsPerWeek 15',
      'recoveryWeekEvery 0',
      'phases []',
      'name 501 chars',
      'long.startKm 501 chars',
      'segment pace 51 chars',
      'strength duplicates',
    ]) {
      expect(labels, `AC-F05-2 vector ${required}`).toContain(required);
    }
  });
});

describe('AC-F05-2 — unknown keys are rejected at every level (strict objects)', () => {
  const levels: Array<{ label: string; parentPath: string; value: (key: string) => unknown }> = [
    { label: 'root', parentPath: '', value: (key) => ({ ...template(), [key]: 1 }) },
    {
      label: 'target',
      parentPath: 'target',
      value: (key) => withPath(template(), `target.${key}`, 1),
    },
    {
      label: 'weeks',
      parentPath: 'weeks',
      value: (key) => withPath(template(), `weeks.${key}`, 1),
    },
    {
      label: 'constraints',
      parentPath: 'constraints',
      value: (key) => withPath(template(), `constraints.${key}`, 1),
    },
    {
      label: 'weekPattern',
      parentPath: 'weekPattern',
      value: (key) => withPath(template(), `weekPattern.${key}`, 1),
    },
    {
      label: 'phases.0',
      parentPath: 'phases.0',
      value: (key) => withPath(template(), `phases.0.${key}`, 1),
    },
    {
      label: 'progression.long',
      parentPath: 'progression.long',
      value: (key) => withPath(template(), `progression.long.${key}`, 1),
    },
    {
      label: 'progression.quality',
      parentPath: 'progression.quality',
      value: (key) => withPath(template(), `progression.quality.${key}`, 1),
    },
    {
      label: 'sessions.0',
      parentPath: 'sessions.0',
      value: (key) => withPath(template(), `sessions.0.${key}`, 1),
    },
    {
      label: 'sessions.0.segments.0',
      parentPath: 'sessions.0.segments.0',
      value: (key) => withPath(template(), `sessions.0.segments.0.${key}`, 1),
    },
    {
      label: 'tests.0',
      parentPath: 'tests.0',
      value: (key) => withPath(template(), `tests.0.${key}`, 1),
    },
  ];

  it.each(levels)('rejects an unknown key on $label', ({ parentPath, value, label }) => {
    expectUnrecognizedKey(
      templateSchema,
      value('unexpectedKey'),
      'unexpectedKey',
      parentPath,
      label,
    );
  });

  it('rejects an envelope key on the template document (Template is not a stored record)', () => {
    for (const key of ['createdAt', 'updatedAt', 'deletedAt']) {
      expectUnrecognizedKey(
        templateSchema,
        { ...template(), [key]: key === 'deletedAt' ? null : '2026-12-06T05:30:00.000Z' },
        key,
        '',
        `template + ${key}`,
      );
    }
  });

  it('rejects a removed key while keeping the rest valid (missing-field counterpart)', () => {
    const paths = rejectPaths(
      templateSchema,
      withoutPath(template(), 'constraints'),
      'missing constraints',
    );
    expect(paths).toContain('constraints');
  });
});

describe('F05 boundaries — the accepted ends of every range', () => {
  const boundaryVectors: Array<{ label: string; value: unknown }> = [
    { label: 'runsPerWeek 1', value: template({ runsPerWeek: 1 }) },
    { label: 'runsPerWeek 14', value: template({ runsPerWeek: 14 }) },
    {
      label: 'weeks all 1',
      value: withPath(
        withPath(withPath(template(), 'weeks.min', 1), 'weeks.ideal', 1),
        'weeks.max',
        1,
      ),
    },
    {
      label: 'weeks all 104',
      value: withPath(
        withPath(withPath(template(), 'weeks.min', 104), 'weeks.ideal', 104),
        'weeks.max',
        104,
      ),
    },
    { label: 'target.distance_m 0.5', value: withPath(template(), 'target.distance_m', 0.5) },
    { label: 'target.distance_m 200000', value: withPath(template(), 'target.distance_m', 200000) },
    {
      label: 'maxWeeklyIncreasePct 0',
      value: withPath(template(), 'constraints.maxWeeklyIncreasePct', 0),
    },
    {
      label: 'maxWeeklyIncreasePct 100',
      value: withPath(template(), 'constraints.maxWeeklyIncreasePct', 100),
    },
    {
      label: 'allowLongRunShareAbove 0',
      value: withPath(template(), 'constraints.allowLongRunShareAbove', 0),
    },
    {
      label: 'allowLongRunShareAbove 1',
      value: withPath(template(), 'constraints.allowLongRunShareAbove', 1),
    },
    {
      label: 'recoveryWeekEvery 1',
      value: withPath(template(), 'constraints.recoveryWeekEvery', 1),
    },
    {
      label: 'recoveryWeekEvery 12',
      value: withPath(template(), 'constraints.recoveryWeekEvery', 12),
    },
    {
      label: 'recoveryWeekFactor 0',
      value: withPath(template(), 'constraints.recoveryWeekFactor', 0),
    },
    {
      label: 'recoveryWeekFactor 1',
      value: withPath(template(), 'constraints.recoveryWeekFactor', 1),
    },
    { label: 'maxLongRunKm 0', value: withPath(template(), 'constraints.maxLongRunKm', 0) },
    { label: 'maxLongRunKm 200', value: withPath(template(), 'constraints.maxLongRunKm', 200) },
    { label: 'taperWeeks 0', value: withPath(template(), 'constraints.taperWeeks', 0) },
    { label: 'taperWeeks 16', value: withPath(template(), 'constraints.taperWeeks', 16) },
    { label: 'strength []', value: withPath(template(), 'weekPattern.strength', []) },
    {
      label: 'strength 7 unique days',
      value: withPath(template(), 'weekPattern.strength', [
        'mon',
        'tue',
        'wed',
        'thu',
        'fri',
        'sat',
        'sun',
      ]),
    },
    {
      label: 'quality/long on every weekday',
      value: withPath(
        withPath(template(), 'weekPattern.quality', 'mon'),
        'weekPattern.long',
        'sun',
      ),
    },
    { label: 'phases 1 entry', value: template({ phases: [{ name: 'base', fraction: 1 }] }) },
    { label: 'fraction 0', value: withPath(template(), 'phases.0.fraction', 0) },
    { label: 'fraction 1', value: withPath(template(), 'phases.0.fraction', 1) },
    { label: 'phase name 50 chars', value: withPath(template(), 'phases.0.name', longString(50)) },
    {
      label: 'long.startKm 200 (number)',
      value: withPath(template(), 'progression.long.startKm', 200),
    },
    {
      label: 'long.startKm 0.5 (number)',
      value: withPath(template(), 'progression.long.startKm', 0.5),
    },
    {
      label: 'long.startKm 1-char string',
      value: withPath(template(), 'progression.long.startKm', 'x'),
    },
    {
      label: 'long.startKm 500-char string',
      value: withPath(template(), 'progression.long.startKm', longString(500)),
    },
    {
      label: 'sessions 1 entry',
      value: template({ sessions: [clone(SPEC_TEMPLATE.sessions[2])] }),
    },
    {
      label: 'segments 1 entry',
      value: withPath(template(), 'sessions.0.segments', [{ type: 'easy' }]),
    },
    {
      label: 'segment distanceKm 0.5',
      value: withPath(template(), 'sessions.0.segments.0.distanceKm', 0.5),
    },
    {
      label: 'segment distanceKm 200',
      value: withPath(template(), 'sessions.0.segments.0.distanceKm', 200),
    },
    { label: 'segment count 1', value: withPath(template(), 'sessions.0.segments.1.count', 1) },
    { label: 'segment count 100', value: withPath(template(), 'sessions.0.segments.1.count', 100) },
    { label: 'segment seconds 1', value: withPath(template(), 'sessions.0.segments.1.seconds', 1) },
    {
      label: 'segment seconds 3600',
      value: withPath(template(), 'sessions.0.segments.1.seconds', 3600),
    },
    {
      label: 'segment type-only minimal',
      value: withPath(template(), 'sessions.0.segments', [{ type: 'easy' }]),
    },
    { label: 'tests []', value: template({ tests: [] }) },
    {
      label: 'tests 20 entries',
      value: template({
        tests: Array.from({ length: 20 }, (_value, index) => ({
          week: (index % 104) + 1,
          kind: 'race',
          distance_m: 5000,
          label: `test ${index}`,
        })),
      }),
    },
    { label: 'test week 1', value: withPath(template(), 'tests.0.week', 1) },
    { label: 'test week 104', value: withPath(template(), 'tests.0.week', 104) },
    {
      label: 'test week 50-char token',
      value: withPath(template(), 'tests.0.week', longString(50)),
    },
    { label: 'test distance_m 200000', value: withPath(template(), 'tests.0.distance_m', 200000) },
    {
      label: 'test label 200 chars',
      value: withPath(template(), 'tests.0.label', longString(200)),
    },
    { label: 'name 200 chars', value: template({ name: longString(200) }) },
    { label: 'id 100 chars', value: template({ id: longString(100) }) },
    { label: 'author 200 chars', value: template({ author: longString(200) }) },
  ];

  it.each(boundaryVectors)('accepts $label', ({ value, label }) => {
    expectAccepts(templateSchema, value, label);
  });

  it('accepts a 500-entry sessions array at the documented ceiling', () => {
    const sessions = Array.from(
      { length: 500 },
      () => clone(SPEC_TEMPLATE.sessions[2]) as unknown as Record<string, unknown>,
    );
    expectAccepts(templateSchema, template({ sessions }), 'sessions 500 entries');
  });

  it('accepts a 50-entry segments array at the documented ceiling', () => {
    const segments = Array.from({ length: 50 }, () => ({ type: 'easy', distanceKm: 1 }));
    expectAccepts(
      templateSchema,
      withPath(template(), 'sessions.0.segments', segments),
      'segments 50 entries',
    );
  });

  it('accepts a 20-entry phases array at the documented ceiling', () => {
    const phases = Array.from({ length: 20 }, (_value, index) => ({
      name: `phase-${index}`,
      fraction: 0.05,
    }));
    expectAccepts(templateSchema, template({ phases }), 'phases 20 entries');
  });
});

describe('F05 failure modes — non-object input never throws', () => {
  it('rejects null, undefined, {}, [], scalars and arrays of templates without throwing', () => {
    for (const [value, label] of [
      [null, 'null'],
      [undefined, 'undefined'],
      [{}, '{}'],
      [[], '[]'],
      [42, '42'],
      ['template', '"template"'],
      [true, 'true'],
      [[clone(SPEC_TEMPLATE)], '[template]'],
    ] as const) {
      expectFailsWithoutThrowing(value, label);
    }
  });

  it('reports every failing field in one pass for a multi-field payload', () => {
    const broken = withPath(
      withPath(withPath(template(), 'runsPerWeek', 0), 'target.distance_m', 0),
      'phases',
      [],
    );
    const paths = rejectPaths(templateSchema, broken, 'multi-field template');
    expect(paths).toEqual(expect.arrayContaining(['runsPerWeek', 'target.distance_m', 'phases']));
    for (const issue of issuesOf(templateSchema, broken, 'multi-field template')) {
      expect(issue.message.trim().length).toBeGreaterThan(0);
    }
  });

  it('a 501-character string fails in every nested string position', () => {
    const positions = [
      ['name', 'name'],
      ['id', 'id'],
      ['author', 'author'],
      ['phases.0.name', 'phases.0.name'],
      ['progression.long.startKm', 'progression.long.startKm'],
      ['progression.quality.startKm', 'progression.quality.startKm'],
      ['sessions.0.id', 'sessions.0.id'],
      ['sessions.0.phase', 'sessions.0.phase'],
      ['sessions.0.kind', 'sessions.0.kind'],
      ['sessions.0.segments.0.type', 'sessions.0.segments.0.type'],
      ['sessions.0.segments.0.pace', 'sessions.0.segments.0.pace'],
      ['sessions.0.segments.0.distanceKm', 'sessions.0.segments.0.distanceKm'],
      ['tests.0.week', 'tests.0.week'],
      ['tests.0.kind', 'tests.0.kind'],
      ['tests.0.label', 'tests.0.label'],
    ] as const;

    for (const [path, label] of positions) {
      expectIssueAtPath(
        templateSchema,
        withPath(template(), path, longString(501)),
        path,
        `501-char ${label}`,
      );
    }
  });
});

describe('REQ-F05-3 / security — template strings are inert data, never executed', () => {
  it.each(PAYLOADS)('accepts %s verbatim in every template string position', (payload) => {
    const positions = [
      'name',
      'author',
      'id',
      'sessions.0.kind',
      'sessions.0.phase',
      'sessions.0.segments.0.type',
      'sessions.0.segments.0.pace',
      'sessions.0.segments.0.distanceKm',
      'progression.long.startKm',
      'tests.0.label',
    ];

    for (const path of positions) {
      const value = withPath(template(), path, payload);
      const result = templateSchema.safeParse(value);
      expect(result.success, `${path} must accept the payload as plain data`).toBe(true);
      if (!result.success) {
        continue;
      }
      // Byte-identical round-trip: nothing interpreted, encoded or mangled.
      expect(stableStringify(result.data)).toBe(stableStringify(value));
    }
  });

  it('never interprets an expression string (no result substitution)', () => {
    const result = templateSchema.safeParse(template());
    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }
    const data = result.data as { progression: { long: { startKm: unknown } } };
    expect(data.progression.long.startKm).toEqual('max(longestRecentRunKm + 1, 10)');
    // A numeric expression result would prove evaluation happened.
    expect(typeof data.progression.long.startKm).not.toBe('number');
  });

  it('parsing is deterministic and never mutates the input', () => {
    const input = template();
    const snapshot = JSON.stringify(input);
    const first = templateSchema.safeParse(input);
    const second = templateSchema.safeParse(input);
    expect(first.success && second.success).toBe(true);
    if (first.success && second.success) {
      expect(second.data).toEqual(first.data);
    }
    expect(JSON.stringify(input)).toBe(snapshot);
  });
});
