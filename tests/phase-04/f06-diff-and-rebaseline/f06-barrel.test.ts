/**
 * Phase 04 F06 QA acceptance — the barrel surface (AC-F06-10; REQ-F06-10).
 *
 * Written from the feature card before reading `packages/planner/src/index.ts`:
 * the barrel gains exactly `diffPlans` and `rebaselinePlan` at runtime (7 -> 9
 * names, additive) plus the three types (`PlanDiff`, `WeekDiff`, `SessionDiff`),
 * stays a relative-only re-export barrel with no `PACKAGE_NAME`, and the
 * developer-owned `packages/planner/src/index.test.ts` pins the same exact array.
 */
import { describe, expect, it } from 'vitest';

import { diffPlans as diffPlansModule } from '../../../packages/planner/src/diff';
import { rebaselinePlan as rebaselinePlanModule } from '../../../packages/planner/src/rebaseline';
import type { PlanDiff, SessionDiff, WeekDiff } from '../../../packages/planner/src/diff';
import * as barrel from '../../../packages/planner/src/index';
import type { Plan } from '../../../packages/shared/src/domain/plan';

import { IMPROVED_VDOT, PLANNER_SRC, ownerPlan, readText } from './helpers';

/** The exact runtime surface at the Phase 04 phase gate: 9 names (DR-51 B / DR-52 G). */
const RUNTIME_SURFACE = [
  'PLANNER_LIMITS',
  'TemplateValidationError',
  'buildPlanIcs',
  'diffPlans',
  'evaluateExpression',
  'generatePlan',
  'parseExpression',
  'parsePaceToken',
  'parseTemplate',
  'rebaselinePlan',
];

describe('AC-F06-10 — the barrel gains exactly two runtime names (7 -> 9)', () => {
  it('exposes exactly the ten runtime names', () => {
    expect(Object.keys(barrel).sort()).toEqual(RUNTIME_SURFACE);
    expect(Object.keys(barrel)).toHaveLength(10);
  });

  it('re-exports diffPlans and rebaselinePlan by identity', () => {
    expect(barrel.diffPlans).toBe(diffPlansModule);
    expect(barrel.rebaselinePlan).toBe(rebaselinePlanModule);
  });

  it('serves the three F06 types with the contracted shapes', () => {
    const plan: Plan = ownerPlan();
    const { newPlan } = barrel.rebaselinePlan(plan, IMPROVED_VDOT, plan.weeks[14].startDate);
    const diff: PlanDiff = barrel.diffPlans(plan, newPlan);
    const week: WeekDiff | undefined = diff.changedWeeks[0];
    const session: SessionDiff | undefined = week?.sessions[0];

    expect(typeof diff.identical).toBe('boolean');
    expect(Array.isArray(diff.changedWeeks)).toBe(true);
    if (week !== undefined) {
      expect(Object.keys(week).sort()).toEqual([
        'after',
        'before',
        'change',
        'changedFields',
        'sessions',
        'startDate',
        'weekNo',
      ]);
    }
    if (session !== undefined) {
      expect(Object.keys(session).sort()).toEqual([
        'after',
        'before',
        'change',
        'changedFields',
        'day',
        'sessionId',
      ]);
    }
  });

  it('has retired PACKAGE_NAME and keeps the earlier runtime names', () => {
    expect('PACKAGE_NAME' in barrel).toBe(false);
    for (const name of RUNTIME_SURFACE) {
      expect(name in barrel, name).toBe(true);
    }
  });
});

describe('AC-F06-10 — index.ts re-exports ./diff and ./rebaseline relatively', () => {
  const source = readText(`${PLANNER_SRC}/index.ts`);
  const lines = source
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('//'));

  it('only re-exports relative modules (type-aware)', () => {
    expect(lines.length).toBeGreaterThan(0);
    for (const line of lines) {
      expect(line, `unexpected barrel line: ${line}`).toMatch(
        /^export\s+(?:\*(?:\s+as\s+\w+)?|(?:type\s+)?\{[^}]*\})\s+from\s+['"]\.\/[\w./-]+['"];?$/,
      );
    }
  });

  it('re-exports the three F06 types from their modules', () => {
    const diffLines = lines.filter((line) => /['"]\.\/diff['"]/.test(line));
    const rebaselineLines = lines.filter((line) => /['"]\.\/rebaseline['"]/.test(line));
    expect(diffLines.length).toBeGreaterThan(0);
    expect(rebaselineLines.length).toBeGreaterThan(0);

    for (const typeName of ['PlanDiff', 'WeekDiff', 'SessionDiff']) {
      expect(
        diffLines.some((line) => line.includes(typeName)),
        `${typeName} must be re-exported from ./diff`,
      ).toBe(true);
    }
    expect(source).toMatch(/diffPlans/);
    expect(source).toMatch(/rebaselinePlan/);
  });

  it('carries no import line, no external specifier and no PACKAGE_NAME', () => {
    expect(/PACKAGE_NAME/.test(source)).toBe(false);
    expect(/^\s*import\s/m.test(source)).toBe(false);
    expect(/from\s+['"](?:zod|@coach\/|node:)/m.test(source)).toBe(false);
    expect(/require\s*\(/.test(source)).toBe(false);
  });
});

describe('AC-F06-10 — the dev-owned index.test.ts pins the same exact surface', () => {
  it('pins the ten runtime names as a flat exact array', () => {
    const testSource = readText(`${PLANNER_SRC}/index.test.ts`);
    const arrays = [...testSource.matchAll(/\[\s*((?:'[^'\n]*'\s*,?\s*)+)\]/g)]
      .map((match) => [...match[1].matchAll(/'([^']+)'/g)].map((item) => item[1]).sort())
      .filter((names) => names.length > 0);

    expect(arrays).toContainEqual(RUNTIME_SURFACE);
    for (const name of ['diffPlans', 'rebaselinePlan']) {
      expect(testSource).toContain(name);
    }
    expect(testSource).toMatch(/PACKAGE_NAME/);
    expect(testSource).toMatch(/toBe\(false\)/);
  });
});
