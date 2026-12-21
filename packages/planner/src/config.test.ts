import { describe, expect, it } from 'vitest';

import { PLANNER_LIMITS, type PlannerLimits } from './config';

describe('PLANNER_LIMITS — the single planner limits object (REQ-F01-4)', () => {
  it('carries exactly the contracted keys and values', () => {
    expect(PLANNER_LIMITS).toEqual({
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
      expressionVariables: [
        'longestRecentRunKm',
        'avgWeeklyKm4w',
        'runsPerWeek',
        'experienceMonths',
      ],
      distanceTokens: ['fill', 'progress', 'progress-'],
      warningCodes: [
        'compressed_plan',
        'stale_fitness',
        'long_run_share_above_limit',
        'volume_ramp_unreachable',
      ],
      planPhases: ['base', 'build', 'peak', 'taper'],
    });
  });

  it('exposes exactly the ten contracted keys and no eleventh', () => {
    expect(Object.keys(PLANNER_LIMITS).sort()).toEqual([
      'distanceTokens',
      'expressionFunctions',
      'expressionVariables',
      'maxExpressionDepth',
      'maxPaceOffsetSeconds',
      'maxStringLength',
      'maxTemplateBytes',
      'paceTokens',
      'planPhases',
      'warningCodes',
    ]);
  });

  it('derives the numeric limits from the §4.1 / DR-50 A3 bounds', () => {
    expect(PLANNER_LIMITS.maxTemplateBytes).toBe(256 * 1024);
    expect(PLANNER_LIMITS.maxStringLength).toBe(500);
    expect(PLANNER_LIMITS.maxExpressionDepth).toBe(8);
    expect(PLANNER_LIMITS.maxPaceOffsetSeconds).toBe(600);

    for (const value of [
      PLANNER_LIMITS.maxTemplateBytes,
      PLANNER_LIMITS.maxStringLength,
      PLANNER_LIMITS.maxExpressionDepth,
      PLANNER_LIMITS.maxPaceOffsetSeconds,
    ]) {
      expect(Number.isInteger(value)).toBe(true);
      expect(value).toBeGreaterThan(0);
    }
  });

  it('lists every vocabulary without duplicates', () => {
    const vocabularies = [
      PLANNER_LIMITS.paceTokens,
      PLANNER_LIMITS.expressionFunctions,
      PLANNER_LIMITS.expressionVariables,
      PLANNER_LIMITS.distanceTokens,
      PLANNER_LIMITS.warningCodes,
      PLANNER_LIMITS.planPhases,
    ];

    for (const vocabulary of vocabularies) {
      expect(vocabulary.length).toBeGreaterThan(0);
      expect(new Set(vocabulary).size).toBe(vocabulary.length);
      for (const entry of vocabulary) {
        expect(typeof entry).toBe('string');
        expect(entry.length).toBeGreaterThan(0);
      }
    }
  });

  it('keeps the §4.1 pace tokens in the §4.1 order', () => {
    expect(PLANNER_LIMITS.paceTokens).toEqual([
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

  it('lists only the three §4.1 named functions, never a general evaluator', () => {
    expect(PLANNER_LIMITS.expressionFunctions).toEqual(['max', 'min', 'round']);
  });

  it('lists the four profile variables an expression may read', () => {
    expect(PLANNER_LIMITS.expressionVariables).toEqual([
      'longestRecentRunKm',
      'avgWeeklyKm4w',
      'runsPerWeek',
      'experienceMonths',
    ]);
  });

  it('lists the §4.1 distanceKm tokens', () => {
    expect(PLANNER_LIMITS.distanceTokens).toEqual(['fill', 'progress', 'progress-']);
  });

  it('lists the four §4.2 warning codes exactly', () => {
    expect(PLANNER_LIMITS.warningCodes).toEqual([
      'compressed_plan',
      'stale_fitness',
      'long_run_share_above_limit',
      'volume_ramp_unreachable',
    ]);
  });

  it('lists the four plan phase names exactly', () => {
    expect(PLANNER_LIMITS.planPhases).toEqual(['base', 'build', 'peak', 'taper']);
  });
});

describe('PLANNER_LIMITS — frozen at every level (AC-F01-4)', () => {
  const frozenArrays: readonly (readonly string[])[] = [
    PLANNER_LIMITS.paceTokens,
    PLANNER_LIMITS.expressionFunctions,
    PLANNER_LIMITS.expressionVariables,
    PLANNER_LIMITS.distanceTokens,
    PLANNER_LIMITS.warningCodes,
    PLANNER_LIMITS.planPhases,
  ];

  it('the object and every vocabulary array are frozen', () => {
    expect(Object.isFrozen(PLANNER_LIMITS)).toBe(true);
    for (const array of frozenArrays) {
      expect(Object.isFrozen(array)).toBe(true);
    }
  });

  it('a scalar cannot be reassigned', () => {
    const mutable = PLANNER_LIMITS as unknown as Record<string, unknown>;

    expect(() => {
      mutable.maxTemplateBytes = 1;
    }).toThrow(TypeError);
    expect(() => {
      mutable.maxStringLength = 1;
    }).toThrow(TypeError);
    expect(() => {
      mutable.maxExpressionDepth = 1;
    }).toThrow(TypeError);
    expect(() => {
      mutable.maxPaceOffsetSeconds = 1;
    }).toThrow(TypeError);

    expect(PLANNER_LIMITS.maxTemplateBytes).toBe(262_144);
    expect(PLANNER_LIMITS.maxStringLength).toBe(500);
    expect(PLANNER_LIMITS.maxExpressionDepth).toBe(8);
    expect(PLANNER_LIMITS.maxPaceOffsetSeconds).toBe(600);
  });

  it('no vocabulary array can be mutated', () => {
    const paceTokens = PLANNER_LIMITS.paceTokens as unknown as string[];
    const functions = PLANNER_LIMITS.expressionFunctions as unknown as string[];
    const warningCodes = PLANNER_LIMITS.warningCodes as unknown as string[];

    expect(() => paceTokens.push('jog')).toThrow(TypeError);
    expect(() => paceTokens.sort()).toThrow(TypeError);
    expect(() => {
      paceTokens[0] = 'jog';
    }).toThrow(TypeError);
    expect(() => functions.pop()).toThrow(TypeError);
    expect(() => warningCodes.splice(0, 1)).toThrow(TypeError);

    expect(PLANNER_LIMITS.paceTokens).toHaveLength(8);
    expect(PLANNER_LIMITS.paceTokens[0]).toBe('easy_slow');
    expect(PLANNER_LIMITS.expressionFunctions).toEqual(['max', 'min', 'round']);
    expect(PLANNER_LIMITS.warningCodes).toHaveLength(4);
  });

  it('a new key cannot be added and no mutation leaks into the live object', () => {
    const mutable = PLANNER_LIMITS as unknown as Record<string, unknown>;

    expect(() => {
      mutable.extraLimit = 1;
    }).toThrow(TypeError);
    expect(() => {
      Object.assign(mutable, { maxTemplateBytes: 1 });
    }).toThrow(TypeError);

    expect(Object.keys(PLANNER_LIMITS)).toHaveLength(10);
    expect(PLANNER_LIMITS.maxTemplateBytes).toBe(262_144);
    expect(PLANNER_LIMITS.planPhases).toEqual(['base', 'build', 'peak', 'taper']);
  });

  it('a consumer spread copy does not leak a mutation back into the frozen original', () => {
    const copy: PlannerLimits = { ...PLANNER_LIMITS, maxStringLength: 250 };

    expect(copy.maxStringLength).toBe(250);
    expect(PLANNER_LIMITS.maxStringLength).toBe(500);
    expect(Object.isFrozen(copy)).toBe(false);
    expect(Object.isFrozen(PLANNER_LIMITS)).toBe(true);
  });
});
