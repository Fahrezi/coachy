/**
 * Phase 04 F02 QA acceptance — behavioural equality pin for the module-local
 * mirrors (DR-53 B3, replacing the overreaching `longestRecentRunKm` arm of the
 * F01 literal re-declaration scan).
 *
 * REQ-F02-7 / AC-F02-6 forbid imports in `pace-token.ts` and `expression.ts`,
 * so both modules necessarily hold module-local mirrors of
 * `PLANNER_LIMITS` (token vocabulary, variable/function vocabularies, the
 * 500/8/600 bounds). A text scan cannot tell a mirrored vocabulary from a
 * drifted limit, so the mirror is pinned by BEHAVIOUR against the F01
 * authority: exactly the tokens and variables `PLANNER_LIMITS` declares are
 * accepted, nothing else is, and every mirrored bound is proven at its
 * accept/reject edge.
 *
 * Written from the feature card and DR-53; deterministic, no network, no clock,
 * no randomness, synthetic data only.
 */
import { describe, expect, it } from 'vitest';

import { PLANNER_LIMITS } from '../../../packages/planner/src/config';
import {
  evaluateExpression,
  parseExpression,
  type ExpressionVariables,
} from '../../../packages/planner/src/expression';
import { parsePaceToken } from '../../../packages/planner/src/pace-token';

const VARIABLES: ExpressionVariables = {
  longestRecentRunKm: 10,
  avgWeeklyKm4w: 25,
  runsPerWeek: 4,
  experienceMonths: 36,
};

/** The F01 authority's variable names, read through the frozen config. */
const CONTRACT_VARIABLES = [...PLANNER_LIMITS.expressionVariables];
const CONTRACT_TOKENS = [...PLANNER_LIMITS.paceTokens];

describe('DR-53 B3 — the pace-token mirror equals PLANNER_LIMITS.paceTokens', () => {
  it('accepts exactly the eight contracted tokens, each with offset 0', () => {
    expect(CONTRACT_TOKENS).toHaveLength(8);
    expect(new Set(CONTRACT_TOKENS).size).toBe(8);
    expect([...CONTRACT_TOKENS].sort()).toEqual([
      'current_race',
      'easy_fast',
      'easy_slow',
      'goal',
      'interval',
      'marathon',
      'rep',
      'threshold',
    ]);

    for (const token of CONTRACT_TOKENS) {
      expect(parsePaceToken(token), token).toStrictEqual({ base: token, offsetSeconds: 0 });
    }
  });

  it('accepts nothing adjacent to the vocabulary: prefixes, suffixes and variants are null', () => {
    // `easy` is a genuine prefix of two contracted tokens; a prefix-matching
    // mirror would wrongly accept it.
    for (const near of [
      'easy',
      'eas',
      'easyslow',
      'easy_slow_',
      '_easy_slow',
      'easy_slow2',
      'threshold_',
      'thresh',
      'interval ',
      ' interval',
      'rep ',
      'Rep',
      'marathons',
      'goals',
      'current_races',
      'current_race_',
      'EASY_FAST',
      'currentRace',
    ]) {
      expect(parsePaceToken(near), near).toBeNull();
    }
  });

  it('the accepted token set is exactly the contract set (no extra, no missing)', () => {
    const candidates = [
      ...CONTRACT_TOKENS,
      'easy',
      'tempo',
      'recovery',
      'long',
      'fast',
      'slow',
      'race_pace',
      'mp',
      'hmp',
    ];
    const accepted = candidates.filter((candidate) => parsePaceToken(candidate) !== null);
    expect(accepted.sort()).toEqual([...CONTRACT_TOKENS].sort());
  });
});

describe('DR-53 B3 — the expression mirror equals PLANNER_LIMITS.expressionVariables', () => {
  it('accepts exactly the four contracted variables and evaluates each to its supplied value', () => {
    expect(CONTRACT_VARIABLES).toHaveLength(4);
    expect([...CONTRACT_VARIABLES].sort()).toEqual([
      'avgWeeklyKm4w',
      'experienceMonths',
      'longestRecentRunKm',
      'runsPerWeek',
    ]);

    for (const name of CONTRACT_VARIABLES) {
      const parsed = parseExpression(name);
      expect(parsed.ok, name).toBe(true);
      if (!parsed.ok) throw new Error(parsed.message);
      expect(parsed.node).toStrictEqual({ kind: 'variable', name });
      const supplied = 3.5 + CONTRACT_VARIABLES.indexOf(name);
      const variables = { ...VARIABLES, [name]: supplied } as ExpressionVariables;
      expect(evaluateExpression(parsed.node, variables), name).toBe(supplied);
    }
  });

  it('rejects a fifth identifier: the mirror is not a wider vocabulary', () => {
    for (const extra of [
      'weeklyMileage',
      'weeklyMileageKm',
      'longestRunKm',
      'avgWeeklyKm',
      'runsPerWeek1',
      'ExperienceMonths',
      'experiencemonths',
      'goalMarathonSeconds',
    ]) {
      expect(CONTRACT_VARIABLES as readonly string[], extra).not.toContain(extra);
      const parsed = parseExpression(extra);
      expect(parsed.ok, extra).toBe(false);
      const called = parseExpression(`${extra}(1, 2)`);
      expect(called.ok, `${extra}(1, 2)`).toBe(false);
    }
  });

  it('the accepted variable set is exactly the contract set (no extra, no missing)', () => {
    const candidates = [
      ...CONTRACT_VARIABLES,
      'weeklyMileage',
      'longestRun',
      'runs',
      'experience',
      'runsPerWeek4w',
      'avgWeeklyKm4W',
      'x',
    ];
    const accepted = candidates.filter((candidate) => parseExpression(candidate).ok);
    expect(accepted.sort()).toEqual([...CONTRACT_VARIABLES].sort());
  });

  it('accepts the three contracted functions and no fourth', () => {
    expect([...PLANNER_LIMITS.expressionFunctions]).toEqual(['max', 'min', 'round']);
    const candidates = [
      ...PLANNER_LIMITS.expressionFunctions,
      'abs',
      'floor',
      'ceil',
      'sum',
      'pow',
    ];
    const accepted = candidates.filter((candidate) => parseExpression(`${candidate}(2, 3)`).ok);
    // `round` takes exactly one argument, so it is exercised separately below.
    expect(accepted.sort()).toEqual(['max', 'min']);
    expect(parseExpression('round(2.5)').ok).toBe(true);
  });
});

describe('DR-53 B3 — the mirrored bounds hold at their accept/reject edges', () => {
  it('pins maxStringLength = 500 by behaviour (500 accepted, 501 rejected)', () => {
    expect(PLANNER_LIMITS.maxStringLength).toBe(500);

    // A 500-digit decimal literal is grammatically valid on its own, so the
    // accept/reject pair isolates LENGTH: only the 501st character changes the
    // outcome.
    const atLimit = '9'.repeat(500);
    expect(atLimit).toHaveLength(500);
    expect(parseExpression(atLimit).ok).toBe(true);

    const overLimit = '9'.repeat(501);
    expect(overLimit).toHaveLength(501);
    expect(parseExpression(overLimit).ok).toBe(false);

    expect(parseExpression(' '.repeat(501)).ok).toBe(false);
  });

  it('pins maxExpressionDepth = 8 by behaviour (8 accepted, 9 rejected)', () => {
    expect(PLANNER_LIMITS.maxExpressionDepth).toBe(8);

    for (const depth of [1, 2, 4, 8]) {
      expect(
        parseExpression(`${'('.repeat(depth)}1${')'.repeat(depth)}`).ok,
        `depth ${depth}`,
      ).toBe(true);
      expect(
        parseExpression(`${'max('.repeat(depth)}1${', 2)'.repeat(depth)}`).ok,
        `call depth ${depth}`,
      ).toBe(true);
    }
    for (const depth of [9, 10, 20]) {
      expect(
        parseExpression(`${'('.repeat(depth)}1${')'.repeat(depth)}`).ok,
        `depth ${depth}`,
      ).toBe(false);
      expect(
        parseExpression(`${'max('.repeat(depth)}1${', 2)'.repeat(depth)}`).ok,
        `call depth ${depth}`,
      ).toBe(false);
    }
  });

  it('pins maxPaceOffsetSeconds = 600 by behaviour (600 accepted, 601 rejected)', () => {
    expect(PLANNER_LIMITS.maxPaceOffsetSeconds).toBe(600);

    expect(parsePaceToken('goal+600s')).toStrictEqual({ base: 'goal', offsetSeconds: 600 });
    expect(parsePaceToken('goal-600s')).toStrictEqual({ base: 'goal', offsetSeconds: -600 });
    expect(parsePaceToken('goal+601s')).toBeNull();
    expect(parsePaceToken('goal-601s')).toBeNull();
    expect(parsePaceToken('goal+1s')).toStrictEqual({ base: 'goal', offsetSeconds: 1 });
    expect(parsePaceToken('goal+0s')).toBeNull();
  });
});
