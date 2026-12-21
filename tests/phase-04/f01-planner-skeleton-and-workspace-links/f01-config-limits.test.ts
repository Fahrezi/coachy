/**
 * Phase 04 F01 QA acceptance — the frozen `PLANNER_LIMITS` contract
 * (REQ-F01-4, AC-F01-4, DR-50 A4).
 *
 * Written from the feature card's REQ-F01-4 + Interface Contract before
 * reading the implementation.
 *
 * KEY COUNT RULING: AC-F01-4 says "the 11 contracted keys", while REQ-F01-4
 * ("exactly these keys"), the Interface Contract (10 fields) and DR-50 A4 all
 * enumerate exactly 10 named keys. No 11th key is named anywhere in the card,
 * the plan or the decisions record. By precedence (REQ/Interface
 * Contract/DR-50 A4 are the authoritative enumeration; AC wording is a count
 * slip) the contract is the exact 10-key set below. An 11th invented key, a
 * missing key, a wrong value or a freeze leak is a defect.
 */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

import { PLANNER_LIMITS } from '../../../packages/planner/src/config';
import type { PlannerLimits } from '../../../packages/planner/src/config';
import { REPO_ROOT } from './helpers';

/** REQ-F01-4 / Interface Contract, verbatim. */
const EXPECTED: PlannerLimits = {
  maxTemplateBytes: 262_144,
  maxStringLength: 500,
  maxExpressionDepth: 8,
  maxPaceOffsetSeconds: 600,
  paceTokens: [
    'easy_slow',
    'easy_fast',
    'threshold',
    'interval',
    'rep',
    'marathon',
    'goal',
    'current_race',
  ],
  expressionFunctions: ['max', 'min', 'round'],
  expressionVariables: ['longestRecentRunKm', 'avgWeeklyKm4w', 'runsPerWeek', 'experienceMonths'],
  distanceTokens: ['fill', 'progress', 'progress-'],
  warningCodes: [
    'compressed_plan',
    'stale_fitness',
    'long_run_share_above_limit',
    'volume_ramp_unreachable',
  ],
  planPhases: ['base', 'build', 'peak', 'taper'],
};

const EXPECTED_KEYS = Object.keys(EXPECTED).sort();

function captureThrown(action: () => void): unknown {
  try {
    action();
    return undefined;
  } catch (error) {
    return error;
  }
}

describe('AC-F01-4 — PLANNER_LIMITS has the contracted keys and values', () => {
  it('has exactly the ten contracted keys (REQ-F01-4 / Interface Contract / DR-50 A4)', () => {
    expect(EXPECTED_KEYS).toHaveLength(10);
    expect(Object.keys(PLANNER_LIMITS).sort()).toEqual(EXPECTED_KEYS);
  });

  it('equals the REQ-F01-4 values exactly (no extra, missing or changed value)', () => {
    expect(PLANNER_LIMITS).toEqual(EXPECTED);
  });

  it('pins the four numeric limits at the §4.1 values', () => {
    expect(PLANNER_LIMITS.maxTemplateBytes).toBe(262_144);
    expect(PLANNER_LIMITS.maxStringLength).toBe(500);
    expect(PLANNER_LIMITS.maxExpressionDepth).toBe(8);
    expect(PLANNER_LIMITS.maxPaceOffsetSeconds).toBe(600);
  });

  it('keeps the eight §4.1 pace tokens in the §4.1 order', () => {
    expect([...PLANNER_LIMITS.paceTokens]).toEqual([
      'easy_slow',
      'easy_fast',
      'threshold',
      'interval',
      'rep',
      'marathon',
      'goal',
      'current_race',
    ]);
  });

  it('pins the vocabularies and rejects duplicates in every array', () => {
    expect([...PLANNER_LIMITS.expressionFunctions]).toEqual(['max', 'min', 'round']);
    expect([...PLANNER_LIMITS.expressionVariables]).toEqual([
      'longestRecentRunKm',
      'avgWeeklyKm4w',
      'runsPerWeek',
      'experienceMonths',
    ]);
    expect([...PLANNER_LIMITS.distanceTokens]).toEqual(['fill', 'progress', 'progress-']);
    expect([...PLANNER_LIMITS.warningCodes]).toEqual([
      'compressed_plan',
      'stale_fitness',
      'long_run_share_above_limit',
      'volume_ramp_unreachable',
    ]);
    expect([...PLANNER_LIMITS.planPhases]).toEqual(['base', 'build', 'peak', 'taper']);

    for (const key of [
      'paceTokens',
      'expressionFunctions',
      'expressionVariables',
      'distanceTokens',
      'warningCodes',
      'planPhases',
    ] as const) {
      const values = [...PLANNER_LIMITS[key]];
      expect(new Set(values).size, `${key} must have no duplicates`).toBe(values.length);
    }
  });
});

describe('AC-F01-4 — PLANNER_LIMITS is deep-frozen (mutation leaks nothing)', () => {
  it('is frozen on the object and on all six arrays', () => {
    expect(Object.isFrozen(PLANNER_LIMITS)).toBe(true);
    for (const key of [
      'paceTokens',
      'expressionFunctions',
      'expressionVariables',
      'distanceTokens',
      'warningCodes',
      'planPhases',
    ] as const) {
      expect(Object.isFrozen(PLANNER_LIMITS[key]), `${key} must be frozen`).toBe(true);
    }
  });

  it('rejects a scalar write with a TypeError and keeps the value', () => {
    const mutable = PLANNER_LIMITS as unknown as Record<string, number>;
    const thrown = captureThrown(() => {
      mutable.maxTemplateBytes = 1;
    });
    expect(thrown).toBeInstanceOf(TypeError);
    expect(PLANNER_LIMITS.maxTemplateBytes).toBe(262_144);
  });

  it('rejects push, pop, sort, splice, index writes and length writes on every array', () => {
    for (const key of [
      'paceTokens',
      'expressionFunctions',
      'expressionVariables',
      'distanceTokens',
      'warningCodes',
      'planPhases',
    ] as const) {
      const array = PLANNER_LIMITS[key] as unknown as string[];
      const before = [...PLANNER_LIMITS[key]];

      for (const action of [
        () => array.push('tampered'),
        () => array.pop(),
        () => array.sort(),
        () => array.splice(0, 1),
        () => {
          array[0] = 'tampered';
        },
        () => {
          array.length = 0;
        },
      ]) {
        expect(captureThrown(action), `${key} mutation must throw`).toBeInstanceOf(TypeError);
      }

      expect([...PLANNER_LIMITS[key]]).toEqual(before);
    }
  });

  it('rejects a new key and an Object.assign write, and leaves the key set unchanged', () => {
    const extensible = PLANNER_LIMITS as unknown as Record<string, unknown>;

    expect(
      captureThrown(() => {
        extensible.eleventhKey = 1;
      }),
    ).toBeInstanceOf(TypeError);
    expect(
      captureThrown(() => {
        Object.assign(PLANNER_LIMITS, { maxStringLength: 1 });
      }),
    ).toBeInstanceOf(TypeError);

    expect(Object.keys(PLANNER_LIMITS).sort()).toEqual(EXPECTED_KEYS);
    expect(PLANNER_LIMITS.maxStringLength).toBe(500);
  });

  it('a spread copy can be overridden without leaking into the frozen original', () => {
    const copy: PlannerLimits = {
      ...PLANNER_LIMITS,
      maxTemplateBytes: 1_024,
      paceTokens: [...PLANNER_LIMITS.paceTokens, 'custom'],
    };

    expect(copy.maxTemplateBytes).toBe(1_024);
    expect(copy.paceTokens).toContain('custom');
    expect(Object.isFrozen(copy)).toBe(false);

    expect(PLANNER_LIMITS.maxTemplateBytes).toBe(262_144);
    expect([...PLANNER_LIMITS.paceTokens]).toEqual([...EXPECTED.paceTokens]);
  });
});

describe('REQ-F01-4 / Interface Contract — PlannerLimits type contract (tsc probes)', () => {
  const tsc = join(REPO_ROOT, 'node_modules', '.bin', 'tsc');
  const fixtures = join(import.meta.dirname, 'fixtures');
  const compile = (file: string) =>
    spawnSync(
      tsc,
      [
        '--noEmit',
        '--pretty',
        'false',
        '--strict',
        '--skipLibCheck',
        '--target',
        'ES2022',
        '--module',
        'ESNext',
        '--moduleResolution',
        'Bundler',
        file,
      ],
      { encoding: 'utf8', cwd: REPO_ROOT },
    );

  it('has a local TypeScript compiler available', () => {
    expect(existsSync(tsc)).toBe(true);
  });

  it('accepts a consumer reading all ten fields and a spread override', () => {
    const result = compile(join(fixtures, 'limits-positive-probe.ts'));
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;
    expect(result.status, output).toBe(0);
    expect(/error TS/.test(output)).toBe(false);
  });

  it('rejects a write to a readonly scalar or array (negative control)', () => {
    const result = compile(join(fixtures, 'limits-negative-probe.ts'));
    const output = `${result.stdout ?? ''}${result.stderr ?? ''}`;
    expect(result.status).not.toBe(0);
    expect(output).toMatch(/error TS/);
  });
});
