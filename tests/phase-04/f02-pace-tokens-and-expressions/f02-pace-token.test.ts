/**
 * Phase 04 F02 QA acceptance — pace-token grammar (REQ-F02-1, REQ-F02-2;
 * AC-F02-1, AC-F02-2).
 *
 * Written from the feature card before reading the implementation. The eight
 * tokens and the 1..600 offset bound are the card/spec vocabulary, not values
 * read from the implementation; PLANNER_LIMITS is cross-checked, not trusted.
 */
import { describe, expect, it } from 'vitest';

import { PLANNER_LIMITS } from '../../../packages/planner/src/config';
import {
  parsePaceToken,
  type PaceBase,
  type PaceToken,
} from '../../../packages/planner/src/pace-token';

const TOKENS: readonly PaceBase[] = [
  'easy_slow',
  'easy_fast',
  'threshold',
  'interval',
  'rep',
  'marathon',
  'goal',
  'current_race',
];

const OFFSET_MAGNITUDES = [1, 5, 30, 600] as const;

describe('AC-F02-1 / REQ-F02-1 — the vocabulary matches the card and PLANNER_LIMITS', () => {
  it('exposes exactly the eight contracted tokens', () => {
    expect(TOKENS).toHaveLength(8);
    expect(new Set(TOKENS).size).toBe(8);
    expect([...PLANNER_LIMITS.paceTokens].sort()).toEqual([...TOKENS].sort());
    expect(PLANNER_LIMITS.maxPaceOffsetSeconds).toBe(600);
  });
});

describe('AC-F02-1 — every token × every offset form parses', () => {
  for (const token of TOKENS) {
    for (const magnitude of OFFSET_MAGNITUDES) {
      it(`${token}: bare, +${magnitude}s and -${magnitude}s`, () => {
        const cases: Array<[string, number]> = [
          [token, 0],
          [`${token}+${magnitude}s`, magnitude],
          [`${token}-${magnitude}s`, -magnitude],
        ];

        for (const [source, expectedOffset] of cases) {
          expect(parsePaceToken(source), source).toStrictEqual({
            base: token,
            offsetSeconds: expectedOffset,
          });
        }
      });
    }
  }

  it('accepts the offset boundaries 1 and 600 and a mid value 59/60', () => {
    for (const n of [1, 59, 60, 599, 600]) {
      expect(parsePaceToken(`threshold+${n}s`)?.offsetSeconds).toBe(n);
      expect(parsePaceToken(`threshold-${n}s`)?.offsetSeconds).toBe(-n);
    }
  });

  it('returns a fresh two-field object per call with no other fields', () => {
    const first: PaceToken = parsePaceToken('goal+5s') as PaceToken;
    const second: PaceToken = parsePaceToken('goal+5s') as PaceToken;

    expect(first).not.toBe(second);
    expect(first).toStrictEqual(second);
    expect(Object.keys(first).sort()).toEqual(['base', 'offsetSeconds']);
    expect(first).toStrictEqual({ base: 'goal', offsetSeconds: 5 });

    // Mutating one result must not leak into the next call.
    first.offsetSeconds = 999;
    expect(parsePaceToken('goal+5s')).toStrictEqual({ base: 'goal', offsetSeconds: 5 });
  });
});

describe('AC-F02-2 — invalid pace strings return null and never throw', () => {
  const INVALID_STRINGS: readonly string[] = [
    '',
    ' ',
    '  ',
    ' goal',
    'goal ',
    '\tgoal',
    'goal\n',
    '\ngoal',
    'goal\u0000',
    'goal\u00a0',
    'easy_slow+1s+1s',
    'easy_slow+1s-1s',
    'threshold+1s ',
    ' threshold+1s',
    'EASY_SLOW',
    'GOAL',
    'Goal',
    'easySlow',
    'easy slow',
    'easy-slow',
    'tempo',
    'fast',
    'recovery',
    'long',
    'unknown',
    'easy_slow_',
    'goal+0s',
    'goal-0s',
    'goal+00s',
    'goal+000s',
    'goal+01s',
    'goal+001s',
    'goal-01s',
    'goal-001s',
    'goal+601s',
    'goal-601s',
    'goal+602s',
    'goal+999s',
    'goal+1000s',
    'goal+1.5s',
    'goal+1.0s',
    'goal+1.s',
    'goal+.5s',
    'goal+0.5s',
    'goal+s',
    'goal-',
    'goal+',
    'goal+ 5s',
    'goal +5s',
    'goal+5 s',
    'goal+5',
    'goal+5m',
    'goal+1m',
    'goal+5S',
    'goal+5 s ',
    'goal++5s',
    'goal+-5s',
    'goal-+5s',
    'goal--5s',
    'goal+5s+',
    'goal-600s-600s',
    'goal+1_0s',
    'goal+1e2s',
    '<script>alert(1)</script>',
    'goal;alert(1)',
    'goal`',
    "goal'",
    'goal"',
    'goal+5s;alert(1)',
    'goal + ',
    `${'a'.repeat(500)}`,
    `${'a'.repeat(501)}`,
    `goal${' '.repeat(497)}`,
  ];

  for (const source of INVALID_STRINGS) {
    it(`rejects ${JSON.stringify(source.length > 40 ? `${source.slice(0, 40)}…(${source.length})` : source)}`, () => {
      expect(() => parsePaceToken(source)).not.toThrow();
      expect(parsePaceToken(source)).toBeNull();
    });
  }

  it('rejects a 501-character source and any trailing padding past the exact grammar', () => {
    const padded = `goal+5s${' '.repeat(501 - 7)}`;
    expect(padded).toHaveLength(501);
    expect(parsePaceToken(padded)).toBeNull();
    expect(parsePaceToken(`goal${' '.repeat(500 - 4)}`)).toBeNull();
  });

  it('returns null for every non-string input without throwing or coercing', () => {
    const NON_STRINGS: readonly unknown[] = [
      null,
      undefined,
      0,
      1,
      NaN,
      true,
      false,
      {},
      [],
      ['goal'],
      { toString: () => 'goal' },
      new String('goal'),
      Symbol('goal'),
      () => 'goal',
    ];

    for (const value of NON_STRINGS) {
      expect(() => parsePaceToken(value as unknown as string)).not.toThrow();
      expect(parsePaceToken(value as unknown as string)).toBeNull();
    }
  });
});
