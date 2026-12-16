/**
 * F06 — Barrel acceptance tests (REQ-F06-9, AC-F06-10) and the shared-shape
 * structural pins (AC-F06-8/9).
 *
 * `packages/shared/src/index.ts` must re-export the eight F06 runtime symbols
 * (`adviceSchema`, `adjustmentTypeSchema`, `adjustmentParamsSchema`,
 * `adjustmentSchema`, `agentSnapshotSessionSchema`, `agentSnapshotSchema`,
 * `proposedAdjustmentSchema`, `agentOutputSchema`) plus the six contract types
 * (`Advice`, `Adjustment`, `AdjustmentType`, `AgentSnapshot`,
 * `ProposedAdjustment`, `AgentOutput`), which are erased at runtime. The exact
 * whole-barrel symbol-set pin lives in
 * `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` and is extended
 * for F06 there (DR-14 item 3 / DR-24 A … DR-27 A).
 */
import { describe, expect, it } from 'vitest';

import * as adjustmentModule from '../../../packages/shared/src/domain/adjustment';
import * as adviceModule from '../../../packages/shared/src/domain/advice';
import * as agentModule from '../../../packages/shared/src/domain/agent';
import * as barrel from '../../../packages/shared/src/index';
import type {
  Adjustment,
  AdjustmentType,
  Advice,
  AgentOutput,
  AgentSnapshot,
  ProposedAdjustment,
} from '../../../packages/shared/src/index';
import {
  ADJUSTMENT_KEYS,
  ADVICE_KEYS,
  AGENT_OUTPUT_KEYS,
  F06_BARREL_RUNTIME,
  SNAPSHOT_KEYS,
  SNAPSHOT_SESSION_KEYS,
  adjustment,
  advice,
  agentOutput,
  longString,
  proposal,
  snapshot,
  snapshotSession,
  withPath,
} from './f06-fixtures';

describe('REQ-F06-9 — the barrel re-exports every F06 symbol', () => {
  it.each(F06_BARREL_RUNTIME)('re-exports %s as a defined value', (name) => {
    expect(name in barrel, name).toBe(true);
    expect(barrel[name], name).toBeDefined();
  });

  it('exports exactly the contracted runtime symbols from the three modules', () => {
    expect(Object.keys(adviceModule).sort()).toEqual(['adviceSchema']);
    expect(Object.keys(adjustmentModule).sort()).toEqual([
      'adjustmentParamsSchema',
      'adjustmentSchema',
      'adjustmentTypeSchema',
    ]);
    expect(Object.keys(agentModule).sort()).toEqual([
      'agentOutputSchema',
      'agentSnapshotSchema',
      'agentSnapshotSessionSchema',
      'proposedAdjustmentSchema',
    ]);
  });

  it('preserves module identity (barrel re-exports, never re-implements)', () => {
    expect(barrel.adviceSchema).toBe(adviceModule.adviceSchema);
    expect(barrel.adjustmentTypeSchema).toBe(adjustmentModule.adjustmentTypeSchema);
    expect(barrel.adjustmentParamsSchema).toBe(adjustmentModule.adjustmentParamsSchema);
    expect(barrel.adjustmentSchema).toBe(adjustmentModule.adjustmentSchema);
    expect(barrel.agentSnapshotSessionSchema).toBe(agentModule.agentSnapshotSessionSchema);
    expect(barrel.agentSnapshotSchema).toBe(agentModule.agentSnapshotSchema);
    expect(barrel.proposedAdjustmentSchema).toBe(agentModule.proposedAdjustmentSchema);
    expect(barrel.agentOutputSchema).toBe(agentModule.agentOutputSchema);
  });

  it('exposes the six contracted types through the barrel (type-level pin)', () => {
    // These bindings only compile if the barrel re-exports all six names;
    // `import type` is erased at runtime, so the durable declaration pin is the
    // source scan (`f06-source-scan.test.mjs`).
    const adviceValue: Advice = advice() as unknown as Advice;
    const adjustmentValue: Adjustment = adjustment() as unknown as Adjustment;
    const typeValue: AdjustmentType = 'repeat_week';
    const snapshotValue: AgentSnapshot = snapshot() as unknown as AgentSnapshot;
    const proposalValue: ProposedAdjustment = proposal() as unknown as ProposedAdjustment;
    const outputValue: AgentOutput = agentOutput() as unknown as AgentOutput;
    expect([
      adviceValue,
      adjustmentValue,
      typeValue,
      snapshotValue,
      proposalValue,
      outputValue,
    ]).toHaveLength(6);
  });

  it('validates through the barrel exactly as through the modules', () => {
    expect(barrel.adviceSchema.safeParse(advice()).success).toBe(true);
    expect(barrel.adviceSchema.safeParse(advice({ ruleId: null })).success).toBe(false);
    expect(barrel.adjustmentTypeSchema.safeParse('repeat_week').success).toBe(true);
    expect(barrel.adjustmentTypeSchema.safeParse('strength_hold').success).toBe(false);
    expect(barrel.adjustmentParamsSchema.safeParse({ weeks: 1 }).success).toBe(true);
    expect(barrel.adjustmentParamsSchema.safeParse({ nested: { a: 1 } }).success).toBe(false);
    expect(barrel.adjustmentSchema.safeParse(adjustment()).success).toBe(true);
    expect(barrel.adjustmentSchema.safeParse(adjustment({ targetWeekNo: 0 })).success).toBe(false);
    expect(barrel.agentSnapshotSessionSchema.safeParse(snapshotSession()).success).toBe(true);
    expect(barrel.agentSnapshotSchema.safeParse(snapshot()).success).toBe(true);
    expect(
      barrel.agentSnapshotSchema.safeParse(withPath(snapshot(), 'snapshotVersion', 2)).success,
    ).toBe(false);
    expect(barrel.proposedAdjustmentSchema.safeParse(proposal()).success).toBe(true);
    expect(
      barrel.proposedAdjustmentSchema.safeParse(proposal({ reason: longString(401) })).success,
    ).toBe(false);
    expect(barrel.agentOutputSchema.safeParse(agentOutput()).success).toBe(true);
    expect(barrel.agentOutputSchema.safeParse(agentOutput({ schemaVersion: 2 })).success).toBe(
      false,
    );
  });

  it('keeps the F01-F05 barrel surface reachable (no regression)', () => {
    for (const name of [
      'recordBaseShape',
      'ulidSchema',
      'isUlid',
      'createUlid',
      'isoDateTimeSchema',
      'localDateSchema',
      'weekdaySchema',
      'safeTextSchema',
      'toLocalDate',
      'paceSecPerKm',
      'goalSchema',
      'fitnessProfileSchema',
      'injuryHistorySchema',
      'userSettingsSchema',
      'activitySchema',
      'strengthTemplateSchema',
      'templateSchema',
      'planSchema',
      'plannedSessionSchema',
    ]) {
      expect(name in barrel, name).toBe(true);
    }
  });
});

describe('AC-F06-8/9 — structural pins: one proposal shape, envelope only where declared', () => {
  /** The declared `.shape` of a contract `z.ZodObject` (Interface Contract). */
  function shapeOf(schema: unknown, name: string): Record<string, unknown> {
    const shape = (schema as { shape?: Record<string, unknown> }).shape;
    if (!shape) {
      throw new Error(`${name} must be a zod object with a declared shape (Interface Contract)`);
    }
    return shape;
  }

  it('declares exactly the contracted keys on each F06 schema', () => {
    expect(Object.keys(shapeOf(barrel.adviceSchema, 'adviceSchema')).sort()).toEqual([
      ...ADVICE_KEYS,
    ]);
    expect(Object.keys(shapeOf(barrel.adjustmentSchema, 'adjustmentSchema')).sort()).toEqual([
      ...ADJUSTMENT_KEYS,
    ]);
    expect(Object.keys(shapeOf(barrel.agentSnapshotSchema, 'agentSnapshotSchema')).sort()).toEqual([
      ...SNAPSHOT_KEYS,
    ]);
    expect(Object.keys(shapeOf(barrel.agentOutputSchema, 'agentOutputSchema')).sort()).toEqual([
      ...AGENT_OUTPUT_KEYS,
    ]);
    expect(
      Object.keys(shapeOf(barrel.agentSnapshotSessionSchema, 'agentSnapshotSessionSchema')).sort(),
    ).toEqual([...SNAPSHOT_SESSION_KEYS]);
    expect(
      Object.keys(shapeOf(barrel.proposedAdjustmentSchema, 'proposedAdjustmentSchema')).sort(),
    ).toEqual(['params', 'reason', 'type']);
  });

  it('Advice and Adjustment share the F01 envelope schema objects (no drift)', () => {
    const envelopeShape = barrel.recordBaseShape as Record<string, unknown>;
    for (const schemaName of ['adviceSchema', 'adjustmentSchema'] as const) {
      const shape = shapeOf(barrel[schemaName], schemaName);
      for (const field of ['id', 'schemaVersion', 'createdAt', 'updatedAt', 'deletedAt']) {
        expect(shape[field], `${schemaName}.${field}`).toBe(envelopeShape[field]);
      }
    }
  });

  it('AgentSnapshot and AgentOutput declare no envelope field at all', () => {
    for (const schemaName of ['agentSnapshotSchema', 'agentOutputSchema'] as const) {
      const shape = shapeOf(barrel[schemaName], schemaName);
      for (const field of ['id', 'createdAt', 'updatedAt', 'deletedAt']) {
        expect(field in shape, `${schemaName} must not declare ${field}`).toBe(false);
      }
    }
    expect('snapshotVersion' in shapeOf(barrel.agentSnapshotSchema, 'agentSnapshotSchema')).toBe(
      true,
    );
    expect('schemaVersion' in shapeOf(barrel.agentOutputSchema, 'agentOutputSchema')).toBe(true);
  });

  it('the same proposal object is validated by snapshot.engine and AgentOutput', () => {
    const shared = proposal();
    expect(
      barrel.agentSnapshotSchema.safeParse(
        snapshot({ engine: { advice: [], proposedAdjustments: [shared] } }),
      ).success,
    ).toBe(true);
    expect(
      barrel.agentOutputSchema.safeParse(agentOutput({ proposedAdjustments: [shared] })).success,
    ).toBe(true);
  });
});
