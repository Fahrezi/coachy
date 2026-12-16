/**
 * F06 — `AgentSnapshot` (+ `agentSnapshotSessionSchema`) acceptance tests.
 *
 * Written from the feature card (REQ-F06-4/5, AC-F06-4/5/9),
 * `COACH_APP_BUILD_PLAN_V2.md` §5.3, the F03/F05 contracts it reuses and
 * DR-17/DR-18, before reading `domain/agent.ts`.
 *
 * The snapshot is a **payload, not a record**: no envelope (`id`, timestamps,
 * `deletedAt`) and no `schemaVersion` — only `snapshotVersion` (AC-F06-9).
 */
import { describe, expect, it } from 'vitest';

import {
  agentSnapshotSchema,
  agentSnapshotSessionSchema,
} from '../../../packages/shared/src/domain/agent';
import {
  ATHLETE_KEYS,
  CURRENT_WEEK_KEYS,
  CONFIDENCES,
  ENGINE_ADVICE_KEYS,
  ENGINE_KEYS,
  FEASIBILITIES,
  FITNESS_KEYS,
  INJURY_HISTORY,
  LAST_ACTIVITY_KEYS,
  LAST_WEEK_KEYS,
  LIMITS_KEYS,
  PHASES,
  SESSION_SLOTS,
  SNAPSHOT_GOAL_KEYS,
  SNAPSHOT_KEYS,
  SNAPSHOT_SESSION_KEYS,
  SECOND_ULID,
  WEEKDAYS,
  assertReadableIssues,
  expectAccepts,
  expectIssueAtPath,
  expectRejectedUnder,
  expectUnrecognizedKey,
  issuesOf,
  longString,
  proposal,
  rejectPaths,
  snapshot,
  snapshotSession,
  snapshotWithoutActivity,
  stableStringify,
  withPath,
  withoutPath,
} from './f06-fixtures';

interface ParsedSnapshot {
  athlete: Record<string, unknown>;
  goal: Record<string, unknown>;
  fitness: Record<string, unknown>;
  currentWeek: { sessions: Array<Record<string, unknown>> };
  last4Weeks: Array<Record<string, unknown>>;
  lastActivity: Record<string, unknown> | null;
  engine: { advice: Array<Record<string, unknown>>; proposedAdjustments: unknown[] };
  limits: Record<string, unknown>;
}

function parseSnapshot(value: unknown, label: string): ParsedSnapshot {
  const result = agentSnapshotSchema.safeParse(value);
  if (!result.success) {
    throw new Error(
      `expected ${label} to parse, got: ${JSON.stringify(
        result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`),
      )}`,
    );
  }
  return result.data as unknown as ParsedSnapshot;
}

describe('AC-F06-4 / REQ-F06-4 — the §5.3 snapshot payload', () => {
  it('parses the §5.3 example snapshot with engine advice and a proposed adjustment', () => {
    const value = snapshot();
    const result = agentSnapshotSchema.safeParse(value);
    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }
    expect(stableStringify(result.data)).toBe(stableStringify(value));
    expect(Object.keys(result.data as Record<string, unknown>).sort()).toEqual([...SNAPSHOT_KEYS]);

    const parsed = result.data as unknown as ParsedSnapshot;
    expect(parsed.athlete).toMatchObject({ experienceMonths: 7, injuryHistory: 'none' });
    expect(parsed.goal).toMatchObject({ distance_m: 42195, time_s: 14400, weeksLeft: 28 });
    expect(parsed.fitness.easyPaceRange_s_per_km).toEqual([443, 526]);
    expect(parsed.currentWeek.sessions).toHaveLength(3);
    expect(parsed.last4Weeks[0]).toMatchObject({ weekNo: 2, avgRpe: 5, missed: 0 });
    expect(parsed.lastActivity?.userNote).toBe('Left calf felt tight at km 10, no pain after.');
    expect(parsed.engine.advice[0]).toMatchObject({ ruleId: 'R09', severity: 'info' });
    expect(parsed.engine.proposedAdjustments).toHaveLength(1);
    expect(parsed.limits.allowedAdjustmentTypes).toEqual([
      'repeat_week',
      'adjust_pace',
      'swap_days',
      'reduce_volume',
    ]);
  });

  it('declares exactly the contracted keys at every level', () => {
    const parsed = parseSnapshot(snapshot(), 'snapshot key audit');
    const keysOf = (value: Record<string, unknown>) => Object.keys(value).sort();

    expect(keysOf(parsed.athlete)).toEqual([...ATHLETE_KEYS]);
    expect(keysOf(parsed.goal)).toEqual([...SNAPSHOT_GOAL_KEYS]);
    expect(keysOf(parsed.fitness)).toEqual([...FITNESS_KEYS]);
    expect(keysOf(parsed.currentWeek as unknown as Record<string, unknown>)).toEqual([
      ...CURRENT_WEEK_KEYS,
    ]);
    expect(keysOf(parsed.currentWeek.sessions[0])).toEqual([...SNAPSHOT_SESSION_KEYS]);
    expect(keysOf(parsed.last4Weeks[0])).toEqual([...LAST_WEEK_KEYS]);
    expect(keysOf(parsed.lastActivity as Record<string, unknown>)).toEqual([...LAST_ACTIVITY_KEYS]);
    expect(keysOf(parsed.engine as unknown as Record<string, unknown>)).toEqual([...ENGINE_KEYS]);
    expect(keysOf(parsed.engine.advice[0])).toEqual([...ENGINE_ADVICE_KEYS]);
    expect(keysOf(parsed.limits)).toEqual([...LIMITS_KEYS]);
  });

  it('accepts an athlete with no activity yet (lastActivity null, last4Weeks empty)', () => {
    const parsed = parseSnapshot(snapshotWithoutActivity(), 'snapshot without activity');
    expect(parsed.lastActivity).toBeNull();
    expect(parsed.last4Weeks).toEqual([]);
  });

  it('accepts empty engine arrays, empty sessions and null optional values', () => {
    expectAccepts(
      agentSnapshotSchema,
      snapshot({
        engine: { advice: [], proposedAdjustments: [] },
        currentWeek: {
          weekNo: 1,
          phase: 'base',
          plannedKm: 0,
          doneKm: 0,
          sessions: [],
        },
        lastActivity: null,
        last4Weeks: [],
      }),
      'empty snapshot payload',
    );
    expectAccepts(
      agentSnapshotSchema,
      withPath(snapshot(), 'lastActivity.avgHr', null),
      'lastActivity.avgHr null',
    );
    expectAccepts(
      agentSnapshotSchema,
      withPath(snapshot(), 'lastActivity.rpe', null),
      'lastActivity.rpe null',
    );
    expectAccepts(
      agentSnapshotSchema,
      withPath(snapshot(), 'last4Weeks.0.avgRpe', null),
      'last4Weeks avgRpe null',
    );
    expectAccepts(
      agentSnapshotSchema,
      withPath(snapshot(), 'lastActivity.userNote', null),
      'lastActivity.userNote null',
    );
  });

  it('accepts every contracted enum value of the snapshot blocks', () => {
    for (const injuryHistory of INJURY_HISTORY) {
      expectAccepts(
        agentSnapshotSchema,
        withPath(snapshot(), 'athlete.injuryHistory', injuryHistory),
        `injuryHistory ${injuryHistory}`,
      );
    }
    for (const confidence of CONFIDENCES) {
      expectAccepts(
        agentSnapshotSchema,
        withPath(snapshot(), 'fitness.confidence', confidence),
        `confidence ${confidence}`,
      );
    }
    for (const feasibility of FEASIBILITIES) {
      expectAccepts(
        agentSnapshotSchema,
        withPath(snapshot(), 'fitness.feasibility', feasibility),
        `feasibility ${feasibility}`,
      );
    }
    for (const phase of PHASES) {
      expectAccepts(
        agentSnapshotSchema,
        withPath(snapshot(), 'currentWeek.phase', phase),
        `phase ${phase}`,
      );
    }
    for (const slot of SESSION_SLOTS) {
      expectAccepts(
        agentSnapshotSchema,
        withPath(snapshot(), 'currentWeek.sessions.0.slot', slot),
        `session slot ${slot}`,
      );
    }
    for (const day of WEEKDAYS) {
      expectAccepts(
        agentSnapshotSchema,
        withPath(snapshot(), 'currentWeek.sessions.0.day', day),
        `session day ${day}`,
      );
    }
  });

  it('keeps every accepted array ceiling (last4Weeks 12, engine advice 20, proposals 10)', () => {
    const weeks = Array.from({ length: 13 }, (_value, index) => ({
      weekNo: index + 1,
      plannedKm: 20,
      doneKm: 20,
      avgRpe: 5,
      missed: 0,
    }));
    expectAccepts(
      agentSnapshotSchema,
      snapshot({ last4Weeks: weeks.slice(0, 12) }),
      'last4Weeks 12 entries',
    );
    expectIssueAtPath(
      agentSnapshotSchema,
      snapshot({ last4Weeks: weeks }),
      'last4Weeks',
      'last4Weeks 13 entries',
    );

    const adviceEntries = Array.from({ length: 21 }, (_value, index) => ({
      ruleId: `R${String(index + 1).padStart(2, '0')}`,
      severity: 'info',
      message: `advice ${index}`,
    }));
    expectAccepts(
      agentSnapshotSchema,
      snapshot({ engine: { advice: adviceEntries.slice(0, 20), proposedAdjustments: [] } }),
      'engine.advice 20 entries',
    );
    expectIssueAtPath(
      agentSnapshotSchema,
      snapshot({ engine: { advice: adviceEntries, proposedAdjustments: [] } }),
      'engine.advice',
      'engine.advice 21 entries',
    );

    const proposals = Array.from({ length: 11 }, (_value, index) =>
      proposal({ params: { index } }),
    );
    expectAccepts(
      agentSnapshotSchema,
      snapshot({ engine: { advice: [], proposedAdjustments: proposals.slice(0, 10) } }),
      'engine.proposedAdjustments 10 entries',
    );
    expectIssueAtPath(
      agentSnapshotSchema,
      snapshot({ engine: { advice: [], proposedAdjustments: proposals } }),
      'engine.proposedAdjustments',
      'engine.proposedAdjustments 11 entries',
    );
  });

  it('accepts up to 14 sessions in the current week (F05 plan-week ceiling) and more when unbounded', () => {
    const sessions = Array.from({ length: 14 }, (_value, index) =>
      snapshotSession({ kind: `session ${index}` }),
    );
    expectAccepts(
      agentSnapshotSchema,
      withPath(snapshot(), 'currentWeek.sessions', sessions),
      '14 current-week sessions',
    );
  });
});

describe('AC-F06-5 — AgentSnapshot rejection table', () => {
  it('rejects snapshotVersion other than literal 1', () => {
    for (const snapshotVersion of [2, 0, '1', null, undefined, 1.0 + 0.5]) {
      expectIssueAtPath(
        agentSnapshotSchema,
        withPath(snapshot(), 'snapshotVersion', snapshotVersion),
        'snapshotVersion',
        `snapshotVersion ${String(snapshotVersion)}`,
      );
    }
    expectIssueAtPath(
      agentSnapshotSchema,
      withoutPath(snapshot(), 'snapshotVersion'),
      'snapshotVersion',
      'missing snapshotVersion',
    );
  });

  it('rejects an unknown key at every nesting level on the parent path (DR-25 B)', () => {
    const probes: Array<[string, string]> = [
      ['', 'athlete'],
      ['athlete', 'athlete'],
      ['goal', 'goal'],
      ['fitness', 'fitness'],
      ['currentWeek', 'currentWeek'],
      ['currentWeek.sessions.0', 'currentWeek.sessions.0'],
      ['last4Weeks.0', 'last4Weeks.0'],
      ['lastActivity', 'lastActivity'],
      ['engine', 'engine'],
      ['engine.advice.0', 'engine.advice.0'],
      ['engine.proposedAdjustments.0', 'engine.proposedAdjustments.0'],
      ['limits', 'limits'],
    ];

    for (const [parentPath, label] of probes) {
      const key = 'unexpectedKey';
      const value =
        parentPath === ''
          ? { ...snapshot(), [key]: 1 }
          : withPath(snapshot(), `${parentPath}.${key}`, 1);
      expectUnrecognizedKey(
        agentSnapshotSchema,
        value,
        key,
        parentPath,
        `snapshot unknown key at ${label}`,
      );
    }
  });

  it('rejects out-of-scope enum labels and a wrong easyPaceRange cardinality', () => {
    expectIssueAtPath(
      agentSnapshotSchema,
      withPath(snapshot(), 'fitness.confidence', 'unknown'),
      'fitness.confidence',
      'confidence unknown',
    );
    expectIssueAtPath(
      agentSnapshotSchema,
      withPath(snapshot(), 'fitness.feasibility', 'impossible'),
      'fitness.feasibility',
      'feasibility impossible',
    );
    expectIssueAtPath(
      agentSnapshotSchema,
      withPath(snapshot(), 'currentWeek.phase', 'recovery'),
      'currentWeek.phase',
      'phase recovery',
    );
    expectIssueAtPath(
      agentSnapshotSchema,
      withPath(snapshot(), 'athlete.injuryHistory', 'chronic'),
      'athlete.injuryHistory',
      'injuryHistory chronic',
    );
    for (const range of [[443], [443, 526, 600], [], ['443', '526'], 443]) {
      expectRejectedUnder(
        agentSnapshotSchema,
        withPath(snapshot(), 'fitness.easyPaceRange_s_per_km', range),
        'fitness.easyPaceRange_s_per_km',
        `easyPaceRange ${JSON.stringify(range)}`,
      );
    }
  });

  it('rejects last4Weeks / lastActivity values outside the card bounds', () => {
    expectIssueAtPath(
      agentSnapshotSchema,
      withPath(snapshot(), 'last4Weeks.0.avgRpe', 0),
      'last4Weeks.0.avgRpe',
      'avgRpe 0',
    );
    expectIssueAtPath(
      agentSnapshotSchema,
      withPath(snapshot(), 'last4Weeks.0.avgRpe', 11),
      'last4Weeks.0.avgRpe',
      'avgRpe 11',
    );
    expectIssueAtPath(
      agentSnapshotSchema,
      withPath(snapshot(), 'last4Weeks.0.missed', -1),
      'last4Weeks.0.missed',
      'missed -1',
    );
    expectIssueAtPath(
      agentSnapshotSchema,
      withPath(snapshot(), 'last4Weeks.0.missed', 1.5),
      'last4Weeks.0.missed',
      'missed 1.5',
    );
    expectIssueAtPath(
      agentSnapshotSchema,
      withPath(snapshot(), 'lastActivity.userNote', longString(201)),
      'lastActivity.userNote',
      'userNote 201 chars',
    );
    expectAccepts(
      agentSnapshotSchema,
      withPath(snapshot(), 'lastActivity.userNote', longString(200)),
      'userNote 200 chars',
    );
    expectIssueAtPath(
      agentSnapshotSchema,
      withPath(snapshot(), 'lastActivity.rpe', 11),
      'lastActivity.rpe',
      'lastActivity rpe 11',
    );
    expectIssueAtPath(
      agentSnapshotSchema,
      withPath(snapshot(), 'lastActivity.painFlag', 'no'),
      'lastActivity.painFlag',
      'painFlag string',
    );
    expectIssueAtPath(
      agentSnapshotSchema,
      withPath(snapshot(), 'lastActivity.avgHr', 148.5),
      'lastActivity.avgHr',
      'avgHr fractional',
    );
    // `lastActivity` is required-and-nullable: absent/undefined is a failure.
    expectIssueAtPath(
      agentSnapshotSchema,
      withoutPath(snapshot(), 'lastActivity'),
      'lastActivity',
      'missing lastActivity',
    );
    expectIssueAtPath(
      agentSnapshotSchema,
      snapshot({ lastActivity: undefined }),
      'lastActivity',
      'lastActivity undefined',
    );
  });

  it('rejects currentWeek.sessions entries outside the REQ-F06-5 shape', () => {
    expectIssueAtPath(
      agentSnapshotSchema,
      withPath(snapshot(), 'currentWeek.sessions.0.slot', 'easy'),
      'currentWeek.sessions.0.slot',
      'slot easy',
    );
    expectIssueAtPath(
      agentSnapshotSchema,
      withPath(snapshot(), 'currentWeek.sessions.0.day', 'sunday'),
      'currentWeek.sessions.0.day',
      'day sunday',
    );
    expectIssueAtPath(
      agentSnapshotSchema,
      withPath(snapshot(), 'currentWeek.sessions.0.date', '2026-13-01'),
      'currentWeek.sessions.0.date',
      'session date',
    );
    expectIssueAtPath(
      agentSnapshotSchema,
      withPath(snapshot(), 'currentWeek.sessions.0.kind', ''),
      'currentWeek.sessions.0.kind',
      'session kind empty',
    );
    expectIssueAtPath(
      agentSnapshotSchema,
      withPath(snapshot(), 'currentWeek.sessions.0.kind', longString(51)),
      'currentWeek.sessions.0.kind',
      'session kind 51 chars',
    );
    expectIssueAtPath(
      agentSnapshotSchema,
      withPath(snapshot(), 'currentWeek.sessions.0.plannedDistanceM', -1),
      'currentWeek.sessions.0.plannedDistanceM',
      'plannedDistanceM -1',
    );
    expectIssueAtPath(
      agentSnapshotSchema,
      withPath(snapshot(), 'currentWeek.sessions.0.plannedDistanceM', 200001),
      'currentWeek.sessions.0.plannedDistanceM',
      'plannedDistanceM 200001',
    );
    expectIssueAtPath(
      agentSnapshotSchema,
      withPath(snapshot(), 'currentWeek.sessions.0.done', 'yes'),
      'currentWeek.sessions.0.done',
      'done string',
    );
  });

  it('rejects engine entries outside the card bounds', () => {
    expectIssueAtPath(
      agentSnapshotSchema,
      withPath(snapshot(), 'engine.advice.0.ruleId', longString(21)),
      'engine.advice.0.ruleId',
      'engine ruleId 21 chars',
    );
    expectIssueAtPath(
      agentSnapshotSchema,
      withPath(snapshot(), 'engine.advice.0.ruleId', ''),
      'engine.advice.0.ruleId',
      'engine ruleId empty',
    );
    expectIssueAtPath(
      agentSnapshotSchema,
      withPath(snapshot(), 'engine.advice.0.severity', 'urgent'),
      'engine.advice.0.severity',
      'engine severity urgent',
    );
    expectIssueAtPath(
      agentSnapshotSchema,
      withPath(snapshot(), 'engine.advice.0.message', longString(401)),
      'engine.advice.0.message',
      'engine message 401 chars',
    );
    expectIssueAtPath(
      agentSnapshotSchema,
      withPath(snapshot(), 'limits.allowedAdjustmentTypes', ['strength_hold']),
      'limits.allowedAdjustmentTypes.0',
      'out-of-scope adjustment type',
    );
    for (const type of [
      'swap_quality_for_easy',
      'extend_recovery',
      'strength_reduce',
      'REPEAT_WEEK',
    ]) {
      expectRejectedUnder(
        agentSnapshotSchema,
        withPath(snapshot(), 'limits.allowedAdjustmentTypes', [type]),
        'limits.allowedAdjustmentTypes',
        `allowedAdjustmentTypes ${type}`,
      );
    }
  });

  it('rejects missing keys and wrong types at every level', () => {
    for (const path of [
      'asOf',
      'athlete',
      'goal',
      'fitness',
      'currentWeek',
      'last4Weeks',
      'engine',
      'limits',
      'athlete.experienceMonths',
      'athlete.runsPerWeek',
      'goal.distance_m',
      'goal.time_s',
      'goal.raceDate',
      'goal.weeksLeft',
      'fitness.vdot',
      'fitness.goalVdot',
      'fitness.neededRatePerWeek',
      'currentWeek.weekNo',
      'currentWeek.plannedKm',
      'currentWeek.doneKm',
      'currentWeek.sessions',
      'last4Weeks.0.plannedKm',
      'last4Weeks.0.doneKm',
      'last4Weeks.0.weekNo',
      'lastActivity.kind',
      'lastActivity.plannedKm',
      'lastActivity.actualKm',
      'lastActivity.avgPace_s_per_km',
      'engine.advice',
      'engine.proposedAdjustments',
      'limits.maxWeeklyIncreasePct',
    ]) {
      expectIssueAtPath(
        agentSnapshotSchema,
        withoutPath(snapshot(), path),
        path,
        `missing ${path}`,
      );
    }

    for (const [path, value] of [
      ['asOf', '2026-02-30'],
      ['asOf', '2026-12-6'],
      ['athlete', 'athlete'],
      ['goal.distance_m', 0],
      ['goal.time_s', -1],
      ['goal.time_s', 1.5],
      ['goal.raceDate', '2027-06-31'],
      ['fitness.vdot', 'high'],
      ['currentWeek.plannedKm', 'many'],
      ['last4Weeks', 'weeks'],
      ['currentWeek.sessions', 'sessions'],
      ['engine.advice', {}],
      ['limits.allowedAdjustmentTypes', 'all'],
    ] as const) {
      expectRejectedUnder(
        agentSnapshotSchema,
        withPath(snapshot(), path, value),
        path,
        `${path} = ${JSON.stringify(value)}`,
      );
    }
  });

  it('fails on non-object input without throwing', () => {
    for (const value of [null, undefined, 'snapshot', 3, true, [], [snapshot()]]) {
      expect(() => agentSnapshotSchema.safeParse(value)).not.toThrow();
      expect(agentSnapshotSchema.safeParse(value).success).toBe(false);
      assertReadableIssues(issuesOf(agentSnapshotSchema, value, 'snapshot non-object'), 'snapshot');
    }
  });
});

describe('AC-F06-9 — the snapshot carries no record envelope', () => {
  it.each(['id', 'createdAt', 'updatedAt', 'deletedAt', 'schemaVersion'])(
    'rejects the record key %s as an unknown root key',
    (key) => {
      const value = key === 'id' ? SECOND_ULID : '2026-12-06T05:30:00.000Z';
      expectUnrecognizedKey(
        agentSnapshotSchema,
        { ...snapshot(), [key]: value },
        key,
        '',
        `snapshot envelope key ${key}`,
      );
    },
  );

  it('rejects another document version key (snapshotVersion is the only version)', () => {
    expectUnrecognizedKey(
      agentSnapshotSchema,
      { ...snapshot(), outputVersion: 1 },
      'outputVersion',
      '',
      'snapshot document key',
    );
  });
});

describe('REQ-F06-5 — agentSnapshotSessionSchema', () => {
  it('parses a valid session and pins its six keys', () => {
    const result = agentSnapshotSessionSchema.safeParse(snapshotSession());
    expect(result.success).toBe(true);
    if (result.success) {
      expect(Object.keys(result.data as Record<string, unknown>).sort()).toEqual([
        ...SNAPSHOT_SESSION_KEYS,
      ]);
    }
  });

  it('accepts the plannedDistanceM bounds (0 and 200000) and `done` both ways', () => {
    expectAccepts(
      agentSnapshotSessionSchema,
      snapshotSession({ plannedDistanceM: 0, done: true }),
      'zero distance done',
    );
    expectAccepts(
      agentSnapshotSessionSchema,
      snapshotSession({ plannedDistanceM: 200000, done: false }),
      '200 km planned',
    );
  });

  it('rejects out-of-bounds distance, wrong types and unknown keys', () => {
    expectIssueAtPath(
      agentSnapshotSessionSchema,
      snapshotSession({ plannedDistanceM: -1 }),
      'plannedDistanceM',
      'distance -1',
    );
    expectIssueAtPath(
      agentSnapshotSessionSchema,
      snapshotSession({ plannedDistanceM: 200000.5 }),
      'plannedDistanceM',
      'distance 200000.5',
    );
    expectIssueAtPath(
      agentSnapshotSessionSchema,
      snapshotSession({ done: 'true' }),
      'done',
      'done string',
    );
    expectIssueAtPath(
      agentSnapshotSessionSchema,
      snapshotSession({ slot: 'easy' }),
      'slot',
      'slot easy',
    );
    expectUnrecognizedKey(
      agentSnapshotSessionSchema,
      snapshotSession({ status: 'planned' }),
      'status',
      '',
      'session status key',
    );
    expect(agentSnapshotSessionSchema.safeParse(null).success).toBe(false);
  });

  it('a proposal validates identically inside the snapshot engine block and in AgentOutput', () => {
    const good = proposal();
    expectAccepts(
      agentSnapshotSchema,
      snapshot({ engine: { advice: [], proposedAdjustments: [good] } }),
      'snapshot with good proposal',
    );
    expect(
      rejectPaths(
        agentSnapshotSchema,
        snapshot({
          engine: { advice: [], proposedAdjustments: [proposal({ type: 'strength_hold' })] },
        }),
        'snapshot with bad proposal type',
      ),
    ).toContain('engine.proposedAdjustments.0.type');
  });
});
