/**
 * F06 — Seeded property tests (REQ-F06-1 … REQ-F06-8).
 *
 * Deterministic: fixed seeds (`mulberry32`), no clock, no network, synthetic
 * data only. Coverage per the card's "Required Test Coverage" and the phase
 * plan's property-test convention:
 *
 *   - 10,000 seeded out-of-range mutations across `Advice`, `Adjustment`,
 *     `AgentSnapshot`, `AgentOutput`, `proposedAdjustmentSchema` and
 *     `agentSnapshotSessionSchema` are rejected and name the mutated field;
 *   - 10,000 seeded unknown keys at every nesting level are rejected on the
 *     parent path with the key named (`unrecognized_keys`, DR-25 B);
 *   - 3,000 seeded in-range payloads round-trip unchanged and survive a
 *     JSON round-trip;
 *   - 2,000 seeded `params` records obey the flat-record invariants;
 *   - 2,000 seeded random JSON values never make `safeParse` throw.
 */
import { describe, expect, it } from 'vitest';

import { adviceSchema } from '../../../packages/shared/src/domain/advice';
import {
  adjustmentParamsSchema,
  adjustmentSchema,
} from '../../../packages/shared/src/domain/adjustment';
import {
  agentOutputSchema,
  agentSnapshotSchema,
  agentSnapshotSessionSchema,
  proposedAdjustmentSchema,
} from '../../../packages/shared/src/domain/agent';
import {
  ADJUSTMENT_TYPES,
  CONFIDENCES,
  FEASIBILITIES,
  INJURY_HISTORY,
  PHASES,
  PRIORITIES,
  SAFETY_FLAGS,
  SESSION_SLOTS,
  SEVERITIES,
  STATUSES,
  WEEKDAYS,
  adjustment,
  advice,
  agentOutput,
  envelope,
  expectUnrecognizedKey,
  longString,
  mulberry32,
  paramsWithKeys,
  pick,
  proposal,
  randomInt,
  rejectPaths,
  snapshot,
  snapshotSession,
  stableStringify,
  withPath,
  withoutPath,
} from './f06-fixtures';
import type { Parseable } from './f06-fixtures';

const CROCKFORD = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** A canonical ULID for a small index (26 chars, first char 0-7). */
function ulidFor(index: number): string {
  const low = index % 32;
  const high = Math.floor(index / 32) % 32;
  return `01ARZ3NDEKTSV4RRFFQ69G5F${CROCKFORD[high]}${CROCKFORD[low]}`;
}

/** A random printable string of at most `max` characters (no control chars). */
function text(next: () => number, max: number): string {
  const alphabet = 'abcdefghijklmnopqrstuvwxyz ABC-0123456789';
  const length = randomInt(next, 1, max);
  let value = '';
  for (let index = 0; index < length; index += 1) {
    value += alphabet[randomInt(next, 0, alphabet.length - 1)];
  }
  return value;
}

/** A random subset (no duplicates) of a pool, at most `max` entries. */
function subset<T>(next: () => number, pool: readonly T[], max: number): T[] {
  const copy = [...pool];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = randomInt(next, 0, index);
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy.slice(0, randomInt(next, 0, Math.min(max, pool.length)));
}

/** A random in-range flat `params` record (0-20 keys of primitives). */
function randomParams(next: () => number): Record<string, unknown> {
  const params: Record<string, unknown> = {};
  const count = randomInt(next, 0, 20);
  for (let index = 0; index < count; index += 1) {
    const key = `k${String(index).padStart(2, '0')}`;
    switch (randomInt(next, 0, 3)) {
      case 0:
        params[key] = text(next, 200);
        break;
      case 1:
        params[key] = randomInt(next, -1000, 1000) / 10;
        break;
      case 2:
        params[key] = randomInt(next, 0, 1) === 1;
        break;
      default:
        params[key] = null;
    }
  }
  return params;
}

/** A random in-range §5.4 proposal. */
function randomProposal(next: () => number): Record<string, unknown> {
  return {
    type: pick(next, ADJUSTMENT_TYPES),
    params: randomParams(next),
    reason: text(next, 400),
  };
}

/** A random in-range `Advice`. */
function randomAdvice(next: () => number, index: number): Record<string, unknown> {
  const source = pick(next, ['engine', 'ai'] as const);
  return {
    ...envelope({ id: ulidFor(index) }),
    source,
    ruleId: source === 'engine' ? `R${String(randomInt(next, 1, 22)).padStart(2, '0')}` : null,
    severity: pick(next, SEVERITIES),
    message: text(next, 400),
    date: pick(next, ['2026-12-06', '2026-02-28', '2027-01-01', '2024-02-29']),
    plannedSessionId: randomInt(next, 0, 1) === 0 ? null : ulidFor(index + 1),
    activityId: randomInt(next, 0, 1) === 0 ? null : ulidFor(index + 2),
  };
}

/** A random in-range `Adjustment`. */
function randomAdjustment(next: () => number, index: number): Record<string, unknown> {
  const source = pick(next, ['engine', 'ai'] as const);
  return {
    ...envelope({ id: ulidFor(index) }),
    type: pick(next, ADJUSTMENT_TYPES),
    params: randomParams(next),
    reason: text(next, 400),
    source,
    ruleId: source === 'engine' ? `R${String(randomInt(next, 1, 22)).padStart(2, '0')}` : null,
    status: pick(next, STATUSES),
    targetWeekNo: randomInt(next, 0, 1) === 0 ? null : randomInt(next, 1, 104),
    targetSessionId: randomInt(next, 0, 1) === 0 ? null : ulidFor(index + 3),
    appliedAt:
      randomInt(next, 0, 1) === 0
        ? null
        : pick(next, ['2026-12-07T04:15:00.000Z', '2027-01-01T00:00:00.000Z']),
  };
}

/** A random in-range §5.3 snapshot. */
function randomSnapshot(next: () => number): Record<string, unknown> {
  return {
    snapshotVersion: 1,
    asOf: pick(next, ['2026-12-06', '2026-12-13', '2027-01-04']),
    athlete: {
      experienceMonths: randomInt(next, 0, 1200),
      injuryHistory: pick(next, INJURY_HISTORY),
      runsPerWeek: randomInt(next, 0, 7),
    },
    goal: {
      distance_m: randomInt(next, 1, 200000),
      time_s: randomInt(next, 1, 604800),
      raceDate: pick(next, ['2027-06-20', '2027-01-10', '2028-02-29']),
      weeksLeft: randomInt(next, 0, 104),
    },
    fitness: {
      vdot: randomInt(next, 1, 99),
      confidence: pick(next, CONFIDENCES),
      goalVdot: randomInt(next, 1, 99),
      neededRatePerWeek: randomInt(next, -100, 100) / 100,
      feasibility: pick(next, FEASIBILITIES),
      easyPaceRange_s_per_km: [randomInt(next, 0, 1200), randomInt(next, 0, 1200)],
    },
    currentWeek: {
      weekNo: randomInt(next, 1, 104),
      phase: pick(next, PHASES),
      plannedKm: randomInt(next, 0, 500),
      doneKm: randomInt(next, 0, 500),
      sessions: Array.from({ length: randomInt(next, 0, 14) }, () =>
        snapshotSession({
          day: pick(next, WEEKDAYS),
          date: pick(next, ['2026-12-05', '2026-12-06', '2026-12-07']),
          slot: pick(next, SESSION_SLOTS),
          kind: text(next, 50),
          plannedDistanceM: randomInt(next, 0, 200000),
          done: randomInt(next, 0, 1) === 1,
        }),
      ),
    },
    last4Weeks: Array.from({ length: randomInt(next, 0, 12) }, () => ({
      weekNo: randomInt(next, 1, 104),
      plannedKm: randomInt(next, 0, 500),
      doneKm: randomInt(next, 0, 500),
      avgRpe: randomInt(next, 0, 2) === 0 ? null : randomInt(next, 1, 10),
      missed: randomInt(next, 0, 10),
    })),
    lastActivity:
      randomInt(next, 0, 3) === 0
        ? null
        : {
            kind: text(next, 50),
            plannedKm: randomInt(next, 0, 500),
            actualKm: randomInt(next, 0, 500),
            avgPace_s_per_km: randomInt(next, 0, 1200),
            avgHr: randomInt(next, 0, 2) === 0 ? null : randomInt(next, 25, 250),
            rpe: randomInt(next, 0, 2) === 0 ? null : randomInt(next, 1, 10),
            painFlag: randomInt(next, 0, 1) === 1,
            userNote: randomInt(next, 0, 2) === 0 ? null : text(next, 200),
          },
    engine: {
      advice: Array.from({ length: randomInt(next, 0, 20) }, () => ({
        ruleId: `R${String(randomInt(next, 1, 22)).padStart(2, '0')}`,
        severity: pick(next, SEVERITIES),
        message: text(next, 400),
      })),
      proposedAdjustments: Array.from({ length: randomInt(next, 0, 10) }, () =>
        randomProposal(next),
      ),
    },
    limits: {
      maxWeeklyIncreasePct: randomInt(next, 0, 100),
      allowedAdjustmentTypes: subset(next, ADJUSTMENT_TYPES, 4),
    },
  };
}

/** A random in-range §5.4 `AgentOutput`. */
function randomOutput(next: () => number): Record<string, unknown> {
  return {
    schemaVersion: 1,
    summary: text(next, 400),
    observations: Array.from({ length: randomInt(next, 0, 5) }, () => text(next, 400)),
    recommendations: Array.from({ length: randomInt(next, 0, 5) }, () => ({
      text: text(next, 400),
      priority: pick(next, PRIORITIES),
      basis: text(next, 400),
    })),
    proposedAdjustments: Array.from({ length: randomInt(next, 0, 5) }, () => randomProposal(next)),
    questionsForUser: Array.from({ length: randomInt(next, 0, 2) }, () => text(next, 400)),
    safetyFlags: subset(next, SAFETY_FLAGS, 4),
  };
}

type Family = 'advice' | 'adjustment' | 'snapshot' | 'output' | 'proposal' | 'session';

interface SetMutation {
  family: Family;
  path: string;
  bad: (next: () => number) => unknown;
  /** The issue path the rejection must report (exact or a prefix of it). */
  issueAt: string;
}

const SET_MUTATIONS: SetMutation[] = [
  // Advice (REQ-F06-1)
  { family: 'advice', path: 'source', bad: () => 'human', issueAt: 'source' },
  {
    family: 'advice',
    path: 'source',
    bad: (n) => pick(n, ['', 'AI', 'Engine']),
    issueAt: 'source',
  },
  { family: 'advice', path: 'ruleId', bad: () => null, issueAt: 'ruleId' },
  { family: 'advice', path: 'ruleId', bad: () => longString(21), issueAt: 'ruleId' },
  { family: 'advice', path: 'ruleId', bad: () => '', issueAt: 'ruleId' },
  {
    family: 'advice',
    path: 'severity',
    bad: (n) => pick(n, ['error', 'urgent', 'WARN']),
    issueAt: 'severity',
  },
  { family: 'advice', path: 'message', bad: () => longString(401), issueAt: 'message' },
  {
    family: 'advice',
    path: 'date',
    bad: (n) => pick(n, ['2026-02-30', '2026-12-6', '12/06/2026']),
    issueAt: 'date',
  },
  {
    family: 'advice',
    path: 'plannedSessionId',
    bad: (n) => pick(n, ['nope', '', '01arz3ndektsv4rrffq69g5fav']),
    issueAt: 'plannedSessionId',
  },
  {
    family: 'advice',
    path: 'activityId',
    bad: (n) => pick(n, ['nope', '01ARZ3NDEKTSV4RRFFQ69G5FA']),
    issueAt: 'activityId',
  },
  {
    family: 'advice',
    path: 'id',
    bad: (n) => `0${longString(randomInt(n, 0, 30))}`,
    issueAt: 'id',
  },
  {
    family: 'advice',
    path: 'schemaVersion',
    bad: (n) => randomInt(n, 2, 9),
    issueAt: 'schemaVersion',
  },
  {
    family: 'advice',
    path: 'createdAt',
    bad: (n) => pick(n, ['2026-12-06', '2026-12-06T05:30:00+07:00', 'now']),
    issueAt: 'createdAt',
  },
  {
    family: 'advice',
    path: 'updatedAt',
    bad: (n) => pick(n, ['2026-12-06', '2026-12-06T05:30:00.000']),
    issueAt: 'updatedAt',
  },
  { family: 'advice', path: 'deletedAt', bad: () => 0, issueAt: 'deletedAt' },

  // Adjustment (REQ-F06-2/3)
  {
    family: 'adjustment',
    path: 'type',
    bad: (n) => pick(n, ['strength_hold', 'extend_recovery', 'swap_quality_for_easy']),
    issueAt: 'type',
  },
  { family: 'adjustment', path: 'type', bad: () => 'REPEAT_WEEK', issueAt: 'type' },
  { family: 'adjustment', path: 'params', bad: () => paramsWithKeys(21), issueAt: 'params' },
  {
    family: 'adjustment',
    path: 'params',
    bad: (n) => ({ note: longString(randomInt(n, 201, 400)) }),
    issueAt: 'params.note',
  },
  {
    family: 'adjustment',
    path: 'params',
    bad: (n) => ({ nested: { depth: randomInt(n, 0, 9) } }),
    issueAt: 'params.nested',
  },
  {
    family: 'adjustment',
    path: 'params',
    bad: (n) => ({ array: Array.from({ length: randomInt(n, 1, 3) }, () => 1) }),
    issueAt: 'params.array',
  },
  {
    family: 'adjustment',
    path: 'params',
    bad: () => ({ number: Number.NaN }),
    issueAt: 'params.number',
  },
  { family: 'adjustment', path: 'reason', bad: () => longString(401), issueAt: 'reason' },
  { family: 'adjustment', path: 'source', bad: () => 'manual', issueAt: 'source' },
  { family: 'adjustment', path: 'ruleId', bad: () => null, issueAt: 'ruleId' },
  {
    family: 'adjustment',
    path: 'status',
    bad: (n) => pick(n, ['pending', 'APPLIED', 'archived']),
    issueAt: 'status',
  },
  {
    family: 'adjustment',
    path: 'targetWeekNo',
    bad: (n) => pick(n, [0, 105, -1, 1.5]),
    issueAt: 'targetWeekNo',
  },
  {
    family: 'adjustment',
    path: 'targetSessionId',
    bad: () => 'session-1',
    issueAt: 'targetSessionId',
  },
  {
    family: 'adjustment',
    path: 'appliedAt',
    bad: (n) => pick(n, ['2026-12-07', '2026-12-07T04:15:00+07:00', 'soon']),
    issueAt: 'appliedAt',
  },
  { family: 'adjustment', path: 'id', bad: () => '01ARZ3NDEKTSV4RRFFQ69G5FA', issueAt: 'id' },

  // AgentSnapshot (REQ-F06-4/5)
  {
    family: 'snapshot',
    path: 'snapshotVersion',
    bad: (n) => pick(n, [2, 0, '1']),
    issueAt: 'snapshotVersion',
  },
  {
    family: 'snapshot',
    path: 'asOf',
    bad: (n) => pick(n, ['2026-13-01', '2026-02-30', '2026-1-4']),
    issueAt: 'asOf',
  },
  {
    family: 'snapshot',
    path: 'athlete.injuryHistory',
    bad: (n) => pick(n, ['chronic', 'NONE', '']),
    issueAt: 'athlete.injuryHistory',
  },
  {
    family: 'snapshot',
    path: 'goal.distance_m',
    bad: (n) => pick(n, [0, -1, 200001, Number.NaN]),
    issueAt: 'goal.distance_m',
  },
  {
    family: 'snapshot',
    path: 'goal.time_s',
    bad: (n) => pick(n, [0, -1, 604801, 1.5]),
    issueAt: 'goal.time_s',
  },
  {
    family: 'snapshot',
    path: 'goal.raceDate',
    bad: (n) => pick(n, ['2027-06-31', '2027-6-20']),
    issueAt: 'goal.raceDate',
  },
  {
    family: 'snapshot',
    path: 'fitness.confidence',
    bad: (n) => pick(n, ['unknown', 'stale-ish', '']),
    issueAt: 'fitness.confidence',
  },
  {
    family: 'snapshot',
    path: 'fitness.feasibility',
    bad: (n) => pick(n, ['impossible', 'REALISTIC', 'maybe']),
    issueAt: 'fitness.feasibility',
  },
  {
    family: 'snapshot',
    path: 'fitness.easyPaceRange_s_per_km',
    bad: (n) => (randomInt(n, 0, 1) === 0 ? [443] : [443, 526, 600]),
    issueAt: 'fitness.easyPaceRange_s_per_km',
  },
  {
    family: 'snapshot',
    path: 'currentWeek.phase',
    bad: (n) => pick(n, ['recovery', 'BASE', '']),
    issueAt: 'currentWeek.phase',
  },
  {
    family: 'snapshot',
    path: 'currentWeek.sessions.0.slot',
    bad: (n) => pick(n, ['easy', 'LONG', '']),
    issueAt: 'currentWeek.sessions.0.slot',
  },
  {
    family: 'snapshot',
    path: 'currentWeek.sessions.0.day',
    bad: (n) => pick(n, ['sunday', 'MON', '']),
    issueAt: 'currentWeek.sessions.0.day',
  },
  {
    family: 'snapshot',
    path: 'currentWeek.sessions.0.kind',
    bad: (n) => pick(n, ['', longString(51)]),
    issueAt: 'currentWeek.sessions.0.kind',
  },
  {
    family: 'snapshot',
    path: 'currentWeek.sessions.0.plannedDistanceM',
    bad: (n) => pick(n, [-1, 200001, Number.POSITIVE_INFINITY]),
    issueAt: 'currentWeek.sessions.0.plannedDistanceM',
  },
  {
    family: 'snapshot',
    path: 'currentWeek.sessions.0.done',
    bad: (n) => pick(n, ['yes', 1, null]),
    issueAt: 'currentWeek.sessions.0.done',
  },
  {
    family: 'snapshot',
    path: 'last4Weeks.0.avgRpe',
    bad: (n) => pick(n, [0, 11, 5.5]),
    issueAt: 'last4Weeks.0.avgRpe',
  },
  {
    family: 'snapshot',
    path: 'last4Weeks.0.missed',
    bad: (n) => pick(n, [-1, 1.5, 'none']),
    issueAt: 'last4Weeks.0.missed',
  },
  {
    family: 'snapshot',
    path: 'lastActivity.userNote',
    bad: () => longString(201),
    issueAt: 'lastActivity.userNote',
  },
  {
    family: 'snapshot',
    path: 'lastActivity.rpe',
    bad: (n) => pick(n, [0, 11, 6.5]),
    issueAt: 'lastActivity.rpe',
  },
  {
    family: 'snapshot',
    path: 'lastActivity.avgHr',
    bad: (n) => pick(n, [148.5, Number.NaN]),
    issueAt: 'lastActivity.avgHr',
  },
  {
    family: 'snapshot',
    path: 'lastActivity.painFlag',
    bad: (n) => pick(n, ['no', 0, null]),
    issueAt: 'lastActivity.painFlag',
  },
  {
    family: 'snapshot',
    path: 'engine.advice.0.ruleId',
    bad: (n) => pick(n, ['', longString(21)]),
    issueAt: 'engine.advice.0.ruleId',
  },
  {
    family: 'snapshot',
    path: 'engine.advice.0.severity',
    bad: (n) => pick(n, ['urgent', 'INFO']),
    issueAt: 'engine.advice.0.severity',
  },
  {
    family: 'snapshot',
    path: 'engine.advice.0.message',
    bad: () => longString(401),
    issueAt: 'engine.advice.0.message',
  },
  {
    family: 'snapshot',
    path: 'engine.proposedAdjustments.0.type',
    bad: (n) => pick(n, ['strength_reduce', 'extend_recovery']),
    issueAt: 'engine.proposedAdjustments.0.type',
  },
  {
    family: 'snapshot',
    path: 'engine.proposedAdjustments.0.reason',
    bad: () => longString(401),
    issueAt: 'engine.proposedAdjustments.0.reason',
  },
  {
    family: 'snapshot',
    path: 'limits.allowedAdjustmentTypes',
    bad: (n) => [pick(n, ['strength_hold', 'swap_quality_for_easy'])],
    issueAt: 'limits.allowedAdjustmentTypes',
  },

  // AgentOutput (REQ-F06-7)
  {
    family: 'output',
    path: 'schemaVersion',
    bad: (n) => pick(n, [2, 0, '1']),
    issueAt: 'schemaVersion',
  },
  { family: 'output', path: 'summary', bad: () => longString(401), issueAt: 'summary' },
  {
    family: 'output',
    path: 'observations.0',
    bad: () => longString(401),
    issueAt: 'observations.0',
  },
  {
    family: 'output',
    path: 'recommendations.0.text',
    bad: () => longString(401),
    issueAt: 'recommendations.0.text',
  },
  {
    family: 'output',
    path: 'recommendations.0.basis',
    bad: () => longString(401),
    issueAt: 'recommendations.0.basis',
  },
  {
    family: 'output',
    path: 'recommendations.0.priority',
    bad: (n) => pick(n, ['urgent', 'HIGH', '']),
    issueAt: 'recommendations.0.priority',
  },
  {
    family: 'output',
    path: 'questionsForUser.0',
    bad: () => longString(401),
    issueAt: 'questionsForUser.0',
  },
  {
    family: 'output',
    path: 'safetyFlags',
    bad: (n) => [pick(n, ['injury', 'overtraining', 'PAIN'])],
    issueAt: 'safetyFlags',
  },

  // proposedAdjustmentSchema (REQ-F06-6)
  {
    family: 'proposal',
    path: 'type',
    bad: (n) => pick(n, ['strength_add_set', 'recovery', 'REPEAT_WEEK']),
    issueAt: 'type',
  },
  { family: 'proposal', path: 'params', bad: () => paramsWithKeys(21), issueAt: 'params' },
  {
    family: 'proposal',
    path: 'params',
    bad: () => ({ nested: [1, 2, 3] }),
    issueAt: 'params.nested',
  },
  { family: 'proposal', path: 'reason', bad: () => longString(401), issueAt: 'reason' },

  // agentSnapshotSessionSchema (REQ-F06-5)
  {
    family: 'session',
    path: 'plannedDistanceM',
    bad: (n) => pick(n, [-1, 200000.5]),
    issueAt: 'plannedDistanceM',
  },
  { family: 'session', path: 'slot', bad: (n) => pick(n, ['easy', 'recovery']), issueAt: 'slot' },
  { family: 'session', path: 'day', bad: () => 'sunday', issueAt: 'day' },
  { family: 'session', path: 'date', bad: () => '2026-02-30', issueAt: 'date' },
  { family: 'session', path: 'kind', bad: (n) => pick(n, ['', longString(51)]), issueAt: 'kind' },
  { family: 'session', path: 'done', bad: () => 'true', issueAt: 'done' },
];

/** One delete-mutation vector: a required field removed. */
const DELETE_MUTATIONS: Array<{ family: Family; path: string }> = [
  { family: 'advice', path: 'deletedAt' },
  { family: 'advice', path: 'source' },
  { family: 'adjustment', path: 'appliedAt' },
  { family: 'adjustment', path: 'params' },
  { family: 'snapshot', path: 'lastActivity' },
  { family: 'snapshot', path: 'limits' },
  { family: 'snapshot', path: 'fitness' },
  { family: 'output', path: 'schemaVersion' },
  { family: 'output', path: 'safetyFlags' },
  { family: 'proposal', path: 'reason' },
  { family: 'session', path: 'kind' },
];

function baseFor(family: Family): Record<string, unknown> {
  switch (family) {
    case 'advice':
      return advice();
    case 'adjustment':
      return adjustment();
    case 'snapshot':
      return snapshot();
    case 'output':
      return agentOutput();
    case 'proposal':
      return proposal();
    default:
      return snapshotSession();
  }
}

function schemaFor(family: Family): Parseable {
  switch (family) {
    case 'advice':
      return adviceSchema;
    case 'adjustment':
      return adjustmentSchema;
    case 'snapshot':
      return agentSnapshotSchema;
    case 'output':
      return agentOutputSchema;
    case 'proposal':
      return proposedAdjustmentSchema;
    default:
      return agentSnapshotSessionSchema;
  }
}

/** True when `paths` reports `expected` exactly or as a parent of the issue path. */
function reports(paths: string[], expected: string): boolean {
  return paths.some((path) => path === expected || path.startsWith(`${expected}.`));
}

describe('F06 property — 10,000 seeded out-of-range values are rejected on their field', () => {
  it('rejects every generated mutation and names the mutated field', { timeout: 120000 }, () => {
    const next = mulberry32(20260211);
    const failures: string[] = [];

    for (let index = 0; index < 10000; index += 1) {
      if (index % 10 === 9) {
        const target = pick(next, DELETE_MUTATIONS);
        const label = `${target.family}: missing ${target.path}`;
        try {
          const paths = rejectPaths(
            schemaFor(target.family),
            withoutPath(baseFor(target.family), target.path),
            label,
          );
          const lastSegment = target.path.split('.').pop() as string;
          if (!paths.some((path) => path === target.path || path.endsWith(lastSegment))) {
            failures.push(`${label} reported ${JSON.stringify(paths)}`);
          }
        } catch (error) {
          failures.push(error instanceof Error ? error.message : String(error));
        }
        if (failures.length > 0) {
          break;
        }
        continue;
      }

      const mutation = pick(next, SET_MUTATIONS);
      const value = mutation.bad(next);
      const label = `${mutation.family}.${mutation.path}=${String(value)}`;
      try {
        const paths = rejectPaths(
          schemaFor(mutation.family),
          withPath(baseFor(mutation.family), mutation.path, value),
          label,
        );
        if (!reports(paths, mutation.issueAt)) {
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

describe('F06 property — 10,000 seeded unknown keys are rejected at every level', () => {
  const KNOWN_KEYS = new Set<string>([
    ...Object.keys(advice()),
    ...Object.keys(adjustment()),
    ...Object.keys(snapshot()),
    ...Object.keys(agentOutput()),
    ...Object.keys(proposal()),
    ...Object.keys(snapshotSession()),
    'snapshotVersion',
    'asOf',
    'athlete',
    'goal',
    'fitness',
    'currentWeek',
    'last4Weeks',
    'lastActivity',
    'engine',
    'limits',
    'advice',
    'proposedAdjustments',
    'sessions',
    'distance_m',
    'time_s',
    'raceDate',
    'weeksLeft',
    'vdot',
    'goalVdot',
    'confidence',
    'feasibility',
    'neededRatePerWeek',
    'easyPaceRange_s_per_km',
    'weekNo',
    'phase',
    'plannedKm',
    'doneKm',
    'avgRpe',
    'missed',
    'actualKm',
    'avgPace_s_per_km',
    'avgHr',
    'rpe',
    'painFlag',
    'userNote',
    'maxWeeklyIncreasePct',
    'allowedAdjustmentTypes',
  ]);

  it(
    'rejects every generated unknown key on the parent path (DR-25 B)',
    { timeout: 120000 },
    () => {
      const next = mulberry32(20260212);
      const failures: string[] = [];

      for (let index = 0; index < 10000; index += 1) {
        let key = `extra_${randomInt(next, 0, 999999)}`;
        while (KNOWN_KEYS.has(key)) {
          key = `${key}_`;
        }
        const value = randomInt(next, 0, 100);
        const target = randomInt(next, 0, 16);

        try {
          if (target === 0) {
            expectUnrecognizedKey(
              adviceSchema,
              { ...advice(), [key]: value },
              key,
              '',
              `advice root + ${key}`,
            );
          } else if (target === 1) {
            expectUnrecognizedKey(
              adjustmentSchema,
              { ...adjustment(), [key]: value },
              key,
              '',
              `adjustment root + ${key}`,
            );
          } else if (target === 2) {
            expectUnrecognizedKey(
              agentSnapshotSchema,
              { ...snapshot(), [key]: value },
              key,
              '',
              `snapshot root + ${key}`,
            );
          } else if (target === 3) {
            expectUnrecognizedKey(
              agentOutputSchema,
              { ...agentOutput(), [key]: value },
              key,
              '',
              `output root + ${key}`,
            );
          } else if (target === 4) {
            expectUnrecognizedKey(
              proposedAdjustmentSchema,
              { ...proposal(), [key]: value },
              key,
              '',
              `proposal root + ${key}`,
            );
          } else if (target === 5) {
            expectUnrecognizedKey(
              agentSnapshotSessionSchema,
              { ...snapshotSession(), [key]: value },
              key,
              '',
              `session root + ${key}`,
            );
          } else if (target === 6) {
            expectUnrecognizedKey(
              agentSnapshotSchema,
              withPath(snapshot(), `athlete.${key}`, value),
              key,
              'athlete',
              `snapshot athlete + ${key}`,
            );
          } else if (target === 7) {
            expectUnrecognizedKey(
              agentSnapshotSchema,
              withPath(snapshot(), `goal.${key}`, value),
              key,
              'goal',
              `snapshot goal + ${key}`,
            );
          } else if (target === 8) {
            expectUnrecognizedKey(
              agentSnapshotSchema,
              withPath(snapshot(), `fitness.${key}`, value),
              key,
              'fitness',
              `snapshot fitness + ${key}`,
            );
          } else if (target === 9) {
            expectUnrecognizedKey(
              agentSnapshotSchema,
              withPath(snapshot(), `currentWeek.${key}`, value),
              key,
              'currentWeek',
              `snapshot currentWeek + ${key}`,
            );
          } else if (target === 10) {
            expectUnrecognizedKey(
              agentSnapshotSchema,
              withPath(snapshot(), `currentWeek.sessions.0.${key}`, value),
              key,
              'currentWeek.sessions.0',
              `snapshot session + ${key}`,
            );
          } else if (target === 11) {
            expectUnrecognizedKey(
              agentSnapshotSchema,
              withPath(snapshot(), `last4Weeks.0.${key}`, value),
              key,
              'last4Weeks.0',
              `snapshot last week + ${key}`,
            );
          } else if (target === 12) {
            expectUnrecognizedKey(
              agentSnapshotSchema,
              withPath(snapshot(), `lastActivity.${key}`, value),
              key,
              'lastActivity',
              `snapshot lastActivity + ${key}`,
            );
          } else if (target === 13) {
            expectUnrecognizedKey(
              agentSnapshotSchema,
              withPath(snapshot(), `engine.${key}`, value),
              key,
              'engine',
              `snapshot engine + ${key}`,
            );
          } else if (target === 14) {
            expectUnrecognizedKey(
              agentSnapshotSchema,
              withPath(snapshot(), `engine.advice.0.${key}`, value),
              key,
              'engine.advice.0',
              `snapshot engine advice + ${key}`,
            );
          } else if (target === 15) {
            expectUnrecognizedKey(
              agentOutputSchema,
              withPath(agentOutput(), `recommendations.0.${key}`, value),
              key,
              'recommendations.0',
              `output recommendation + ${key}`,
            );
          } else {
            expectUnrecognizedKey(
              agentOutputSchema,
              withPath(agentOutput(), `proposedAdjustments.0.${key}`, value),
              key,
              'proposedAdjustments.0',
              `output proposal + ${key}`,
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

describe('F06 property — seeded in-range payloads round-trip unchanged', () => {
  it('parses 1,000 generated snapshots and returns the same data', { timeout: 120000 }, () => {
    const next = mulberry32(20260213);
    const failures: string[] = [];
    for (let index = 0; index < 1000; index += 1) {
      const input = randomSnapshot(next);
      const result = agentSnapshotSchema.safeParse(input);
      if (!result.success) {
        failures.push(
          `snapshot ${index} rejected: ${JSON.stringify(
            result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.code}`),
          )}`,
        );
      } else if (stableStringify(result.data) !== stableStringify(input)) {
        failures.push(`snapshot ${index} did not round-trip unchanged`);
      } else {
        const reparsed = agentSnapshotSchema.safeParse(JSON.parse(JSON.stringify(result.data)));
        if (!reparsed.success) {
          failures.push(`snapshot ${index} failed the JSON round-trip`);
        }
      }
      if (failures.length > 0) {
        break;
      }
    }
    expect(failures).toEqual([]);
  });

  it('parses 1,000 generated outputs and returns the same data', { timeout: 120000 }, () => {
    const next = mulberry32(20260214);
    const failures: string[] = [];
    for (let index = 0; index < 1000; index += 1) {
      const input = randomOutput(next);
      const result = agentOutputSchema.safeParse(input);
      if (!result.success) {
        failures.push(
          `output ${index} rejected: ${JSON.stringify(
            result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.code}`),
          )}`,
        );
      } else if (stableStringify(result.data) !== stableStringify(input)) {
        failures.push(`output ${index} did not round-trip unchanged`);
      } else {
        const reparsed = agentOutputSchema.safeParse(JSON.parse(JSON.stringify(result.data)));
        if (!reparsed.success) {
          failures.push(`output ${index} failed the JSON round-trip`);
        }
      }
      if (failures.length > 0) {
        break;
      }
    }
    expect(failures).toEqual([]);
  });

  it('parses 500 generated advices and 500 adjustments unchanged', { timeout: 120000 }, () => {
    const next = mulberry32(20260215);
    const failures: string[] = [];
    for (let index = 0; index < 500; index += 1) {
      const adviceInput = randomAdvice(next, index);
      const adviceResult = adviceSchema.safeParse(adviceInput);
      if (!adviceResult.success) {
        failures.push(
          `advice ${index} rejected: ${JSON.stringify(
            adviceResult.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.code}`),
          )}`,
        );
      } else if (stableStringify(adviceResult.data) !== stableStringify(adviceInput)) {
        failures.push(`advice ${index} did not round-trip`);
      }

      const adjustmentInput = randomAdjustment(next, index);
      const adjustmentResult = adjustmentSchema.safeParse(adjustmentInput);
      if (!adjustmentResult.success) {
        failures.push(
          `adjustment ${index} rejected: ${JSON.stringify(
            adjustmentResult.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.code}`),
          )}`,
        );
      } else if (stableStringify(adjustmentResult.data) !== stableStringify(adjustmentInput)) {
        failures.push(`adjustment ${index} did not round-trip`);
      }

      if (failures.length > 0) {
        break;
      }
    }
    expect(failures).toEqual([]);
  });

  it('never mutates the input while parsing', () => {
    const next = mulberry32(20260216);
    const inputs = Array.from({ length: 20 }, () => randomSnapshot(next));
    const before = stableStringify(inputs);
    for (const input of inputs) {
      agentSnapshotSchema.safeParse(input);
    }
    expect(stableStringify(inputs)).toBe(before);
  });
});

describe('F06 property — params stay a flat, bounded record', () => {
  it(
    'every accepted params record has primitive values and at most 20 keys',
    { timeout: 120000 },
    () => {
      const next = mulberry32(20260217);
      const failures: string[] = [];

      for (let index = 0; index < 2000; index += 1) {
        const params: Record<string, unknown> =
          randomInt(next, 0, 3) === 0
            ? paramsWithKeys(randomInt(next, 0, 25), randomInt(next, 0, 100))
            : randomParams(next);
        if (randomInt(next, 0, 5) === 0) {
          params[`nested_${index}`] = { depth: index };
        }

        const result = adjustmentParamsSchema.safeParse(params);
        if (!result.success) {
          // A rejected record is only acceptable when the input really is invalid.
          const keys = Object.keys(params).length;
          const hasNested = Object.values(params).some(
            (value) => value !== null && typeof value === 'object',
          );
          if (keys <= 20 && !hasNested) {
            failures.push(`params ${index} rejected without a contract violation`);
          }
          continue;
        }

        const parsed = result.data as Record<string, unknown>;
        if (Object.keys(parsed).length > 20) {
          failures.push(`params ${index} kept ${Object.keys(parsed).length} keys`);
        }
        for (const [key, value] of Object.entries(parsed)) {
          if (key.length < 1 || key.length > 50) {
            failures.push(`params ${index} kept an out-of-range key ${JSON.stringify(key)}`);
          }
          if (value !== null && typeof value === 'object') {
            failures.push(`params ${index}.${key} kept a nested value`);
          }
          if (typeof value === 'string' && value.length > 200) {
            failures.push(`params ${index}.${key} kept a ${value.length}-char string`);
          }
          if (typeof value === 'number' && !Number.isFinite(value)) {
            failures.push(`params ${index}.${key} kept a non-finite number`);
          }
        }
        if (stableStringify(JSON.parse(JSON.stringify(parsed))) !== stableStringify(parsed)) {
          failures.push(`params ${index} changed across a JSON round-trip`);
        }
        if (failures.length > 0) {
          break;
        }
      }

      expect(failures).toEqual([]);
    },
  );
});

describe('F06 property — safeParse never throws on random JSON', () => {
  it('survives 2,000 seeded random JSON values for every F06 schema', { timeout: 120000 }, () => {
    const next = mulberry32(20260218);
    const schemas: Array<[string, Parseable]> = [
      ['adviceSchema', adviceSchema],
      ['adjustmentSchema', adjustmentSchema],
      ['adjustmentParamsSchema', adjustmentParamsSchema],
      ['agentSnapshotSchema', agentSnapshotSchema],
      ['agentSnapshotSessionSchema', agentSnapshotSessionSchema],
      ['proposedAdjustmentSchema', proposedAdjustmentSchema],
      ['agentOutputSchema', agentOutputSchema],
    ];

    const randomJson = (depth: number): unknown => {
      switch (randomInt(next, 0, 7)) {
        case 0:
          return null;
        case 1:
          return randomInt(next, 0, 1) === 1;
        case 2:
          return randomInt(next, -1000, 1000);
        case 3:
          return text(next, 60);
        case 4:
          return depth > 2
            ? null
            : Array.from({ length: randomInt(next, 0, 3) }, () => randomJson(depth + 1));
        case 5:
          return depth > 2
            ? null
            : {
                snapshotVersion: randomInt(next, 0, 2),
                schemaVersion: randomInt(next, 0, 2),
                params: randomParams(next),
                summary: text(next, 60),
              };
        case 6:
          return depth > 2 ? null : withProtoKeyProbe(randomJson(depth + 1));
        default:
          return randomInt(next, 0, 1) === 1 ? longString(randomInt(next, 0, 500)) : undefined;
      }
    };

    const failures: string[] = [];
    for (let index = 0; index < 2000; index += 1) {
      const value = randomJson(0);
      for (const [name, schema] of schemas) {
        try {
          const result = schema.safeParse(value);
          if (typeof result.success !== 'boolean') {
            failures.push(`${name} returned a non-boolean success`);
          }
        } catch (error) {
          failures.push(`${name} threw on ${JSON.stringify(value)}: ${String(error)}`);
        }
        if (failures.length > 0) {
          break;
        }
      }
      if (failures.length > 0) {
        break;
      }
    }

    expect(failures).toEqual([]);
  });
});

/** Wrap a value as an object with an own `__proto__` key (pollution probe). */
function withProtoKeyProbe(value: unknown): Record<string, unknown> {
  const wrapper: Record<string, unknown> = { probe: 1 };
  Object.defineProperty(wrapper, '__proto__', {
    value,
    enumerable: true,
    configurable: true,
    writable: true,
  });
  return wrapper;
}
