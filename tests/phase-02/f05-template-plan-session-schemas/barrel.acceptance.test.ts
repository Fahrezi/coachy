/**
 * F05 — Barrel acceptance tests (REQ-F05-8, AC-F05-9).
 *
 * `packages/shared/src/index.ts` must re-export the two new domain modules: six
 * runtime symbols (`TEMPLATE_SCHEMA_VERSION`, `templateSchema`,
 * `plannedTargetSchema`, `plannedSessionSchema`, `planWeekSchema`,
 * `planSchema`) plus the five contract types (`Template`, `PlannedTarget`,
 * `PlannedSession`, `PlanWeek`, `Plan`), which are erased at runtime. The exact
 * whole-barrel runtime symbol-set pin (nothing extra) lives in
 * `tests/phase-02/f01-record-envelope-and-ulid/barrel.test.ts` and is extended
 * for F05 there (DR-14 item 3 / DR-24 A / DR-25 A / DR-26 A).
 */
import { describe, expect, it } from 'vitest';

import * as planModule from '../../../packages/shared/src/domain/plan';
import * as strengthModule from '../../../packages/shared/src/domain/strength';
import * as templateModule from '../../../packages/shared/src/domain/template';
import * as barrel from '../../../packages/shared/src/index';
import type {
  Plan,
  PlanWeek,
  PlannedSession,
  PlannedTarget,
  Template,
} from '../../../packages/shared/src/index';
import {
  F05_BARREL_RUNTIME,
  ULID_PATTERN,
  clone,
  longSession,
  plan,
  planWeek,
  plannedTarget,
  qualitySession,
  SPEC_TEMPLATE,
  strengthSession,
  template,
} from './f05-fixtures';

describe('REQ-F05-8 — the barrel re-exports every F05 symbol', () => {
  it.each(F05_BARREL_RUNTIME)('re-exports %s as a defined value', (name) => {
    expect(name in barrel, name).toBe(true);
    expect(barrel[name], name).toBeDefined();
  });

  it('exports the six contracted runtime symbols and nothing else from the two modules', () => {
    expect(Object.keys(templateModule).sort()).toEqual([
      'TEMPLATE_SCHEMA_VERSION',
      'templateSchema',
    ]);
    expect(Object.keys(planModule).sort()).toEqual([
      'planSchema',
      'planWeekSchema',
      'plannedSessionSchema',
      'plannedTargetSchema',
    ]);
  });

  it('preserves module identity (barrel re-exports, never re-implements)', () => {
    expect(barrel.TEMPLATE_SCHEMA_VERSION).toBe(templateModule.TEMPLATE_SCHEMA_VERSION);
    expect(barrel.templateSchema).toBe(templateModule.templateSchema);
    expect(barrel.plannedTargetSchema).toBe(planModule.plannedTargetSchema);
    expect(barrel.plannedSessionSchema).toBe(planModule.plannedSessionSchema);
    expect(barrel.planWeekSchema).toBe(planModule.planWeekSchema);
    expect(barrel.planSchema).toBe(planModule.planSchema);
  });

  it('the strength link reuses the F04 module binding (one definition, no copy)', () => {
    const shape = barrel.plannedSessionSchema.shape as Record<string, unknown>;
    expect(shape.strengthTemplate).toBeInstanceOf(Object);
    // A strength session validates through the barrel with the F04 enum.
    for (const strengthTemplate of ['A', 'B', 'C']) {
      expect(
        barrel.strengthTemplateSchema.safeParse(strengthTemplate).success,
        strengthTemplate,
      ).toBe(true);
      expect(
        barrel.plannedSessionSchema.safeParse(strengthSession({ strengthTemplate })).success,
        `planned session with ${strengthTemplate}`,
      ).toBe(true);
    }
    expect(
      barrel.plannedSessionSchema.safeParse(strengthSession({ strengthTemplate: 'D' })).success,
    ).toBe(false);
  });

  it('exposes the five contracted types through the barrel (type-level pin)', () => {
    // These bindings only typecheck if the barrel re-exports all five names;
    // `import type` is erased at runtime, so the durable declaration pin is the
    // source scan (`f05-source-scan.test.mjs`).
    const templateValue: Template = template() as unknown as Template;
    const target: PlannedTarget = plannedTarget() as unknown as PlannedTarget;
    const session: PlannedSession = qualitySession() as unknown as PlannedSession;
    const week: PlanWeek = planWeek() as unknown as PlanWeek;
    const planValue: Plan = plan() as unknown as Plan;
    expect([templateValue, target, session, week, planValue]).toHaveLength(5);
  });

  it('validates through the barrel exactly as through the modules', () => {
    expect(barrel.TEMPLATE_SCHEMA_VERSION).toBe(1);
    expect(barrel.templateSchema.safeParse(clone(SPEC_TEMPLATE)).success).toBe(true);
    expect(barrel.templateSchema.safeParse(template({ runsPerWeek: 15 })).success).toBe(false);
    expect(barrel.plannedTargetSchema.safeParse(plannedTarget()).success).toBe(true);
    expect(barrel.plannedTargetSchema.safeParse(plannedTarget({ paceSecPerKm: 0 })).success).toBe(
      false,
    );
    expect(barrel.plannedSessionSchema.safeParse(qualitySession()).success).toBe(true);
    expect(barrel.plannedSessionSchema.safeParse(longSession({ weekNo: 0 })).success).toBe(false);
    expect(barrel.planWeekSchema.safeParse(planWeek()).success).toBe(true);
    expect(barrel.planWeekSchema.safeParse(planWeek({ phase: 'recovery' })).success).toBe(false);
    expect(barrel.planSchema.safeParse(plan()).success).toBe(true);
    expect(barrel.planSchema.safeParse(plan({ version: 0 })).success).toBe(false);
  });

  it('parsed plan sessions keep canonical ULID ids through the barrel', () => {
    const result = barrel.planSchema.safeParse(plan());
    expect(result.success).toBe(true);
    if (!result.success) {
      return;
    }
    const weeks = (result.data as { weeks: Array<{ sessions: Array<{ id: string }> }> }).weeks;
    const ids = weeks.flatMap((week) => week.sessions.map((session) => session.id));
    expect(ids).toHaveLength(6);
    for (const id of ids) {
      expect(ULID_PATTERN.test(id), id).toBe(true);
    }
  });

  it('shares the F01 record envelope schema objects with the F01 module (no drift)', () => {
    const shape = barrel.planSchema.shape as Record<string, unknown>;
    for (const field of ['id', 'schemaVersion', 'createdAt', 'updatedAt', 'deletedAt']) {
      expect(shape[field], `planSchema.${field}`).toBe(
        (barrel.recordBaseShape as Record<string, unknown>)[field],
      );
    }
  });

  it('keeps the F01-F04 barrel surface reachable (no regression)', () => {
    for (const name of [
      'recordBaseShape',
      'ulidSchema',
      'isUlid',
      'isoDateTimeSchema',
      'safeTextSchema',
      'toLocalDate',
      'mondayOfWeek',
      'goalSchema',
      'fitnessProfileSchema',
      'userSettingsSchema',
      'activitySchema',
      'strengthTemplateSchema',
    ]) {
      expect(name in barrel, name).toBe(true);
    }
  });

  it('the strength module still owns the only A/B/C definition', () => {
    expect(Object.keys(strengthModule)).toContain('strengthTemplateSchema');
    expect('strengthTemplateSchema' in templateModule).toBe(false);
    expect('strengthTemplateSchema' in planModule).toBe(false);
  });
});
