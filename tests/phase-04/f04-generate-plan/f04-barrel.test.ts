/**
 * Phase 04 F04 QA acceptance — the barrel surface (AC-F04-12, REQ-F04-12).
 *
 * Written from the feature card before reading the implementation: the barrel
 * gains `generatePlan` (runtime 6 -> 7 names, additive) plus the six F04 types
 * (`VdotInfo`, `PlanWarning`, `PlanWarningCode`, `FitnessProfileLike`, `GoalLike`,
 * `GeneratePlanResult`), keeps relative-only re-exports, and the developer-owned
 * `packages/planner/src/index.test.ts` pins the same exact runtime array.
 */
import { describe, expect, it } from 'vitest';

import { generatePlan as generatePlanModule } from '../../../packages/planner/src/generate-plan';
import type {
  FitnessProfileLike,
  GeneratePlanResult,
  GoalLike,
  PlanWarning,
  PlanWarningCode,
  VdotInfo,
} from '../../../packages/planner/src/generate-plan';
import * as barrel from '../../../packages/planner/src/index';

import {
  OWNER_GOAL,
  OWNER_MEASURED,
  OWNER_NOW,
  OWNER_PROFILE,
  PLANNER_SRC,
  fullTemplate,
  readText,
} from './helpers';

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

describe('AC-F04-12 — the barrel gains exactly one runtime name (6 -> 7)', () => {
  it('exposes exactly the ten runtime names', () => {
    expect(Object.keys(barrel).sort()).toEqual(RUNTIME_SURFACE);
    expect(Object.keys(barrel)).toHaveLength(10);
  });

  it('re-exports generatePlan by identity', () => {
    expect(barrel.generatePlan).toBe(generatePlanModule);
  });

  it('serves the six F04 types with the contracted shapes', () => {
    const vdotInfo: VdotInfo = { currentVdot: 29.72, confidence: 'measured' };
    const profile: FitnessProfileLike = {
      longestRecentRunKm: 12,
      avgWeeklyKm4w: 20,
      runsPerWeek: 2,
      runDays: ['sat', 'sun'],
      strengthDays: ['mon'],
    };
    const goal: GoalLike = { distance_m: 42_195, time_s: 14_400, raceDate: '2027-06-20' };
    const code: PlanWarningCode = 'compressed_plan';
    const warning: PlanWarning = { code, message: 'fixed message' };
    const result: GeneratePlanResult = barrel.generatePlan(
      fullTemplate(),
      profile,
      goal,
      vdotInfo,
      OWNER_NOW,
    );

    expect(vdotInfo.confidence).toBe('measured');
    expect(profile.runDays).toEqual(['sat', 'sun']);
    expect(goal.raceDate).toBe('2027-06-20');
    expect(Object.keys(warning).sort()).toEqual(['code', 'message']);
    expect(result.plan.weeks.length).toBeGreaterThan(0);
    expect(Array.isArray(result.warnings)).toBe(true);
  });
});

describe('AC-F04-12 — index.ts re-exports ./generate-plan relatively', () => {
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

  it('re-exports ./generate-plan including the six F04 types', () => {
    const exportLines = lines.filter((line) => /['"]\.\/generate-plan['"]/.test(line));
    expect(exportLines.length).toBeGreaterThan(0);
    for (const typeName of [
      'VdotInfo',
      'PlanWarning',
      'PlanWarningCode',
      'FitnessProfileLike',
      'GoalLike',
      'GeneratePlanResult',
    ]) {
      expect(
        exportLines.some((line) => line.includes(typeName)),
        `${typeName} must be re-exported from ./generate-plan`,
      ).toBe(true);
    }
    expect(source).toMatch(/generatePlan/);
  });

  it('carries no import line, no external specifier and no PACKAGE_NAME', () => {
    expect(/PACKAGE_NAME/.test(source)).toBe(false);
    expect(/^\s*import\s/m.test(source)).toBe(false);
    expect(/from\s+['"](?:zod|@coach\/|node:)/m.test(source)).toBe(false);
    expect(/require\s*\(/.test(source)).toBe(false);
  });
});

describe('AC-F04-12 — the dev-owned index.test.ts pins the same exact surface', () => {
  it('pins the ten runtime names as a flat exact array', () => {
    const testSource = readText(`${PLANNER_SRC}/index.test.ts`);
    const arrays = [...testSource.matchAll(/\[\s*((?:'[^'\n]*'\s*,?\s*)+)\]/g)]
      .map((match) => [...match[1].matchAll(/'([^']+)'/g)].map((item) => item[1]).sort())
      .filter((names) => names.length > 0);

    expect(arrays).toContainEqual(RUNTIME_SURFACE);
    for (const name of ['generatePlan', 'FitnessProfileLike', 'GeneratePlanResult']) {
      expect(testSource).toContain(name);
    }
    expect(testSource).toMatch(/PACKAGE_NAME/);
    expect(testSource).toMatch(/toBe\(false\)/);
  });
});

describe('AC-F04-12 — generation through the barrel matches generation from the module', () => {
  it('returns the same plan through either entry point', () => {
    const template = fullTemplate();
    const viaBarrel = barrel.generatePlan(
      template,
      OWNER_PROFILE,
      OWNER_GOAL,
      OWNER_MEASURED,
      OWNER_NOW,
    );
    const viaModule = generatePlanModule(
      template,
      OWNER_PROFILE,
      OWNER_GOAL,
      OWNER_MEASURED,
      OWNER_NOW,
    );

    expect(JSON.stringify(viaBarrel.plan)).toBe(JSON.stringify(viaModule.plan));
    expect(viaBarrel.warnings).toEqual(viaModule.warnings);
  });
});
