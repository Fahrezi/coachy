/**
 * F06 — `AgentOutput` (+ `proposedAdjustmentSchema`) acceptance tests.
 *
 * Written from the feature card (REQ-F06-6/7, AC-F06-6/8/9),
 * `COACH_APP_BUILD_PLAN_V2.md` §5.4, DR-17 / DR-18 (`schemaVersion: 1` is
 * required), before reading `domain/agent.ts`.
 *
 * The output is a **document, not a record**: no envelope (`id`, timestamps) —
 * `schemaVersion` is the document version (AC-F06-9).
 */
import { describe, expect, it } from 'vitest';

import {
  agentOutputSchema,
  agentSnapshotSchema,
  proposedAdjustmentSchema,
} from '../../../packages/shared/src/domain/agent';
import {
  AGENT_OUTPUT_KEYS,
  PRIORITIES,
  PROPOSED_ADJUSTMENT_KEYS,
  RECOMMENDATION_KEYS,
  REVIEW_ADJUSTMENT_TYPES,
  SAFETY_FLAGS,
  agentOutput,
  assertReadableIssues,
  expectAccepts,
  expectIssueAtPath,
  expectRejectedUnder,
  expectUnrecognizedKey,
  issuesOf,
  longString,
  paramsWithKeys,
  proposal,
  rejectPaths,
  snapshot,
  stableStringify,
  withPath,
  withoutPath,
} from './f06-fixtures';

interface ParsedOutput {
  observations: string[];
  recommendations: Array<Record<string, unknown>>;
  proposedAdjustments: Array<Record<string, unknown>>;
  questionsForUser: string[];
  safetyFlags: string[];
  schemaVersion: number;
}

function parseOutput(value: unknown, label: string): ParsedOutput {
  const result = agentOutputSchema.safeParse(value);
  if (!result.success) {
    throw new Error(
      `expected ${label} to parse, got: ${JSON.stringify(
        result.error.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`),
      )}`,
    );
  }
  return result.data as unknown as ParsedOutput;
}

describe('AC-F06-6 — agentOutputSchema happy path', () => {
  it('parses a valid §5.4 output with the required schemaVersion: 1', () => {
    const value = agentOutput();
    const result = agentOutputSchema.safeParse(value);
    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }
    expect(stableStringify(result.data)).toBe(stableStringify(value));
    expect(Object.keys(result.data as Record<string, unknown>).sort()).toEqual([
      ...AGENT_OUTPUT_KEYS,
    ]);
    const parsed = result.data as unknown as ParsedOutput;
    expect(parsed.schemaVersion).toBe(1);
    expect(parsed.observations).toHaveLength(2);
    expect(parsed.recommendations[0].priority).toBe('medium');
    expect(parsed.proposedAdjustments[0].type).toBe('repeat_week');
    expect(parsed.questionsForUser).toHaveLength(1);
    expect(parsed.safetyFlags).toEqual(['data_conflict']);
  });

  it('declares exactly the recommendation and proposal keys', () => {
    const parsed = parseOutput(agentOutput(), 'output key audit');
    expect(Object.keys(parsed.recommendations[0]).sort()).toEqual([...RECOMMENDATION_KEYS]);
    expect(Object.keys(parsed.proposedAdjustments[0]).sort()).toEqual([
      ...PROPOSED_ADJUSTMENT_KEYS,
    ]);
  });

  it('accepts empty arrays and every contracted enum value', () => {
    expectAccepts(
      agentOutputSchema,
      agentOutput({
        observations: [],
        recommendations: [],
        proposedAdjustments: [],
        questionsForUser: [],
        safetyFlags: [],
      }),
      'empty output document',
    );
    for (const priority of PRIORITIES) {
      expectAccepts(
        agentOutputSchema,
        withPath(agentOutput(), 'recommendations.0.priority', priority),
        `priority ${priority}`,
      );
    }
    for (const flag of SAFETY_FLAGS) {
      expectAccepts(agentOutputSchema, agentOutput({ safetyFlags: [flag] }), `safety flag ${flag}`);
    }
    expectAccepts(
      agentOutputSchema,
      agentOutput({ safetyFlags: [...SAFETY_FLAGS] }),
      'all four safety flags',
    );
  });

  it('accepts the exact array ceilings and one less', () => {
    const observation = (index: number) => `observation ${index}`;
    expectAccepts(
      agentOutputSchema,
      agentOutput({ observations: Array.from({ length: 5 }, (_v, i) => observation(i)) }),
      '5 observations',
    );
    expectIssueAtPath(
      agentOutputSchema,
      agentOutput({ observations: Array.from({ length: 6 }, (_v, i) => observation(i)) }),
      'observations',
      '6 observations',
    );

    const recommendation = (index: number) => ({
      text: `recommendation ${index}`,
      priority: 'medium',
      basis: 'plannedKm 22, doneKm 8',
    });
    expectAccepts(
      agentOutputSchema,
      agentOutput({ recommendations: Array.from({ length: 5 }, (_v, i) => recommendation(i)) }),
      '5 recommendations',
    );
    expectAccepts(
      agentOutputSchema,
      agentOutput({ recommendations: Array.from({ length: 4 }, (_v, i) => recommendation(i)) }),
      '4 recommendations',
    );
    expectIssueAtPath(
      agentOutputSchema,
      agentOutput({ recommendations: Array.from({ length: 6 }, (_v, i) => recommendation(i)) }),
      'recommendations',
      '6 recommendations',
    );

    const proposals = Array.from({ length: 6 }, (_value, index) => proposal({ params: { index } }));
    expectAccepts(
      agentOutputSchema,
      agentOutput({ proposedAdjustments: proposals.slice(0, 5) }),
      '5 proposed adjustments',
    );
    expectAccepts(
      agentOutputSchema,
      agentOutput({ proposedAdjustments: proposals.slice(0, 4) }),
      '4 proposed adjustments',
    );
    expectIssueAtPath(
      agentOutputSchema,
      agentOutput({ proposedAdjustments: proposals }),
      'proposedAdjustments',
      '6 proposed adjustments',
    );

    expectAccepts(
      agentOutputSchema,
      agentOutput({ questionsForUser: ['one?', 'two?'] }),
      '2 questions',
    );
    expectIssueAtPath(
      agentOutputSchema,
      agentOutput({ questionsForUser: ['one?', 'two?', 'three?'] }),
      'questionsForUser',
      '3 questions',
    );
  });
});

describe('AC-F06-6 — AgentOutput rejection table', () => {
  it('requires schemaVersion to be the literal 1', () => {
    expectIssueAtPath(
      agentOutputSchema,
      withoutPath(agentOutput(), 'schemaVersion'),
      'schemaVersion',
      'missing schemaVersion',
    );
    for (const schemaVersion of [2, 0, '1', null, undefined, 1.5]) {
      expectIssueAtPath(
        agentOutputSchema,
        agentOutput({ schemaVersion }),
        'schemaVersion',
        `schemaVersion ${String(schemaVersion)}`,
      );
    }
  });

  it('bounds summary, observations, recommendation text/basis and questions to 400 chars', () => {
    expectAccepts(agentOutputSchema, agentOutput({ summary: longString(400) }), 'summary 400');
    expectIssueAtPath(
      agentOutputSchema,
      agentOutput({ summary: longString(401) }),
      'summary',
      'summary 401',
    );
    expectIssueAtPath(
      agentOutputSchema,
      withPath(agentOutput(), 'observations.0', longString(401)),
      'observations.0',
      'observation 401',
    );
    expectIssueAtPath(
      agentOutputSchema,
      withPath(agentOutput(), 'recommendations.0.text', longString(401)),
      'recommendations.0.text',
      'recommendation text 401',
    );
    expectIssueAtPath(
      agentOutputSchema,
      withPath(agentOutput(), 'recommendations.0.basis', longString(401)),
      'recommendations.0.basis',
      'recommendation basis 401',
    );
    expectIssueAtPath(
      agentOutputSchema,
      withPath(agentOutput(), 'questionsForUser.0', longString(401)),
      'questionsForUser.0',
      'question 401',
    );
  });

  it('rejects out-of-contract enum labels', () => {
    expectIssueAtPath(
      agentOutputSchema,
      withPath(agentOutput(), 'recommendations.0.priority', 'urgent'),
      'recommendations.0.priority',
      'priority urgent',
    );
    expectIssueAtPath(
      agentOutputSchema,
      agentOutput({ safetyFlags: ['injury'] }),
      'safetyFlags.0',
      'safetyFlags injury',
    );
    for (const flag of ['PAIN', 'overtraining', 'data conflict', '', 1]) {
      expectRejectedUnder(
        agentOutputSchema,
        agentOutput({ safetyFlags: [flag] }),
        'safetyFlags',
        `safetyFlags ${String(flag)}`,
      );
    }
  });

  it('rejects duplicate safety flags', () => {
    for (const safetyFlags of [
      ['pain', 'pain'],
      ['pain', 'overreaching', 'pain'],
      ['goal_unrealistic', 'goal_unrealistic'],
    ]) {
      const paths = rejectPaths(
        agentOutputSchema,
        agentOutput({ safetyFlags }),
        `duplicate flags ${JSON.stringify(safetyFlags)}`,
      );
      expect(paths, JSON.stringify(safetyFlags)).toContain('safetyFlags');
    }
  });

  it('rejects a proposal with an out-of-scope type or bad params', () => {
    for (const type of REVIEW_ADJUSTMENT_TYPES) {
      expectIssueAtPath(
        agentOutputSchema,
        withPath(agentOutput(), 'proposedAdjustments.0.type', type),
        'proposedAdjustments.0.type',
        `proposal type ${type}`,
      );
    }
    expectIssueAtPath(
      agentOutputSchema,
      withPath(agentOutput(), 'proposedAdjustments.0.params', paramsWithKeys(21)),
      'proposedAdjustments.0.params',
      'proposal params 21 keys',
    );
    expectIssueAtPath(
      agentOutputSchema,
      withPath(agentOutput(), 'proposedAdjustments.0.reason', longString(401)),
      'proposedAdjustments.0.reason',
      'proposal reason 401',
    );
    expectRejectedUnder(
      agentOutputSchema,
      withPath(agentOutput(), 'proposedAdjustments.0.params', { nested: { a: 1 } }),
      'proposedAdjustments.0.params',
      'proposal nested params',
    );
  });

  it('rejects an unknown key at the root and in every nested object (DR-25 B)', () => {
    expectUnrecognizedKey(
      agentOutputSchema,
      { ...agentOutput(), extra: true },
      'extra',
      '',
      'output unknown root key',
    );
    expectUnrecognizedKey(
      agentOutputSchema,
      withPath(agentOutput(), 'recommendations.0.evidence', 'x'),
      'evidence',
      'recommendations.0',
      'recommendation unknown key',
    );
    expectUnrecognizedKey(
      agentOutputSchema,
      withPath(agentOutput(), 'proposedAdjustments.0.diff', {}),
      'diff',
      'proposedAdjustments.0',
      'proposal unknown key',
    );
  });

  it('rejects missing keys everywhere', () => {
    for (const path of [
      'summary',
      'observations',
      'recommendations',
      'proposedAdjustments',
      'questionsForUser',
      'safetyFlags',
      'recommendations.0.text',
      'recommendations.0.priority',
      'recommendations.0.basis',
      'proposedAdjustments.0.type',
      'proposedAdjustments.0.params',
      'proposedAdjustments.0.reason',
    ]) {
      expectIssueAtPath(
        agentOutputSchema,
        withoutPath(agentOutput(), path),
        path,
        `missing ${path}`,
      );
    }
  });

  it('fails on non-object input without throwing', () => {
    for (const value of [null, undefined, 'output', 1, false, [], [agentOutput()]]) {
      expect(() => agentOutputSchema.safeParse(value)).not.toThrow();
      expect(agentOutputSchema.safeParse(value).success).toBe(false);
      assertReadableIssues(issuesOf(agentOutputSchema, value, 'output non-object'), 'output');
    }
  });
});

describe('AC-F06-9 — AgentOutput is a document, not a record', () => {
  it.each(['id', 'createdAt', 'updatedAt', 'deletedAt'])(
    'rejects the record key %s as an unknown root key',
    (key) => {
      const value = key === 'id' ? '01ARZ3NDEKTSV4RRFFQ69G5FAV' : '2026-12-06T05:30:00.000Z';
      expectUnrecognizedKey(
        agentOutputSchema,
        { ...agentOutput(), [key]: value },
        key,
        '',
        `output envelope key ${key}`,
      );
    },
  );

  it('rejects the snapshot version key and keeps schemaVersion as the document version', () => {
    expectUnrecognizedKey(
      agentOutputSchema,
      { ...agentOutput(), snapshotVersion: 1 },
      'snapshotVersion',
      '',
      'output snapshot key',
    );
    expectAccepts(agentOutputSchema, agentOutput({ schemaVersion: 1 }), 'document version 1');
  });
});

describe('REQ-F06-6 / AC-F06-8 — proposedAdjustmentSchema is one shared shape', () => {
  it('parses a valid proposal and pins its three keys', () => {
    const result = proposedAdjustmentSchema.safeParse(proposal());
    expect(result.success).toBe(true);
    if (result.success) {
      expect(Object.keys(result.data as Record<string, unknown>).sort()).toEqual([
        ...PROPOSED_ADJUSTMENT_KEYS,
      ]);
    }
  });

  it('accepts all four contracted types and rejects the Review §6.2 types', () => {
    for (const type of ['repeat_week', 'adjust_pace', 'swap_days', 'reduce_volume']) {
      expectAccepts(proposedAdjustmentSchema, proposal({ type }), `proposal ${type}`);
    }
    for (const type of REVIEW_ADJUSTMENT_TYPES) {
      expectIssueAtPath(proposedAdjustmentSchema, proposal({ type }), 'type', `proposal ${type}`);
    }
  });

  it('bounds params and reason exactly as the Adjustment contract does', () => {
    expectAccepts(proposedAdjustmentSchema, proposal({ params: paramsWithKeys(20) }), '20 keys');
    expectIssueAtPath(
      proposedAdjustmentSchema,
      proposal({ params: paramsWithKeys(21) }),
      'params',
      'proposal params 21 keys',
    );
    expectIssueAtPath(
      proposedAdjustmentSchema,
      proposal({ params: { note: longString(201) } }),
      'params.note',
      'proposal param 201 chars',
    );
    expectAccepts(proposedAdjustmentSchema, proposal({ reason: longString(400) }), 'reason 400');
    expectIssueAtPath(
      proposedAdjustmentSchema,
      proposal({ reason: longString(401) }),
      'reason',
      'proposal reason 401',
    );
    expectUnrecognizedKey(
      proposedAdjustmentSchema,
      proposal({ appliedAt: null }),
      'appliedAt',
      '',
      'proposal appliedAt key',
    );
  });

  it('gives the same accept/reject outcome inside the snapshot engine and the output', () => {
    const vectors: Array<[string, Record<string, unknown>, boolean]> = [
      ['valid repeat_week', proposal(), true],
      ['valid adjust_pace', proposal({ type: 'adjust_pace', params: { deltaSecPerKm: -5 } }), true],
      [
        'valid swap_days',
        proposal({ type: 'swap_days', params: { from: 'sat', to: 'sun' } }),
        true,
      ],
      ['valid reduce_volume', proposal({ type: 'reduce_volume', params: { pct: -10 } }), true],
      ['strength type', proposal({ type: 'strength_hold' }), false],
      ['21 params', proposal({ params: paramsWithKeys(21) }), false],
      ['nested params', proposal({ params: { a: { b: 1 } } }), false],
      ['401-char reason', proposal({ reason: longString(401) }), false],
      ['extra key', proposal({ diff: {} }), false],
      ['missing reason', { type: 'repeat_week', params: {} }, false],
    ];

    for (const [label, value, expected] of vectors) {
      const direct = proposedAdjustmentSchema.safeParse(value).success;
      const inSnapshot = agentSnapshotSchema.safeParse(
        snapshot({ engine: { advice: [], proposedAdjustments: [value] } }),
      ).success;
      const inOutput = agentOutputSchema.safeParse(
        agentOutput({ proposedAdjustments: [value] }),
      ).success;
      expect(direct, `${label} direct`).toBe(expected);
      expect(inSnapshot, `${label} in snapshot engine`).toBe(expected);
      expect(inOutput, `${label} in output`).toBe(expected);
    }
  });

  it('rejection paths inside the output and the snapshot name the same sub-field', () => {
    const snapshotPaths = rejectPaths(
      agentSnapshotSchema,
      snapshot({
        engine: { advice: [], proposedAdjustments: [proposal({ type: 'extend_recovery' })] },
      }),
      'snapshot proposal type',
    );
    const outputPaths = rejectPaths(
      agentOutputSchema,
      agentOutput({ proposedAdjustments: [proposal({ type: 'extend_recovery' })] }),
      'output proposal type',
    );
    expect(snapshotPaths).toContain('engine.proposedAdjustments.0.type');
    expect(outputPaths).toContain('proposedAdjustments.0.type');
  });
});
