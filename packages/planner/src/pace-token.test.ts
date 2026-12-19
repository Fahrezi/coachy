import { describe, expect, it } from 'vitest';

import { PLANNER_LIMITS } from './config';
import { parsePaceToken, type PaceBase, type PaceToken } from './pace-token';

const PACE_BASES: readonly PaceBase[] = [
  'easy_slow',
  'easy_fast',
  'threshold',
  'interval',
  'rep',
  'marathon',
  'goal',
  'current_race',
];

const OFFSET_MAGNITUDES = [1, 2, 5, 30, 59, 60, 599, 600] as const;

describe('parsePaceToken — vocabulary stays in sync with PLANNER_LIMITS (REQ-F02-1)', () => {
  it('parses exactly the eight PLANNER_LIMITS tokens', () => {
    expect([...PLANNER_LIMITS.paceTokens]).toEqual([...PACE_BASES]);
    expect(PLANNER_LIMITS.maxPaceOffsetSeconds).toBe(600);

    for (const base of PLANNER_LIMITS.paceTokens) {
      const parsed = parsePaceToken(base);
      expect(parsed).not.toBeNull();
      expect(parsed?.base).toBe(base);
      expect(parsed?.offsetSeconds).toBe(0);
    }
  });
});

describe('parsePaceToken — happy paths and boundaries (AC-F02-1)', () => {
  it.each(PACE_BASES)('%s bare parses with a zero offset', (base) => {
    expect(parsePaceToken(base)).toEqual({ base, offsetSeconds: 0 });
  });

  it.each(PACE_BASES)('%s accepts every signed offset form up to 600 s', (base) => {
    for (const magnitude of OFFSET_MAGNITUDES) {
      expect(parsePaceToken(`${base}+${magnitude}s`)).toEqual({ base, offsetSeconds: magnitude });
      expect(parsePaceToken(`${base}-${magnitude}s`)).toEqual({ base, offsetSeconds: -magnitude });
    }
  });

  it('accepts the 1 s and 600 s boundaries and rejects 0 s and 601 s', () => {
    expect(parsePaceToken('threshold+1s')).toEqual({ base: 'threshold', offsetSeconds: 1 });
    expect(parsePaceToken('threshold-1s')).toEqual({ base: 'threshold', offsetSeconds: -1 });
    expect(parsePaceToken('threshold+600s')).toEqual({ base: 'threshold', offsetSeconds: 600 });
    expect(parsePaceToken('threshold-600s')).toEqual({ base: 'threshold', offsetSeconds: -600 });

    expect(parsePaceToken('threshold+0s')).toBeNull();
    expect(parsePaceToken('threshold-0s')).toBeNull();
    expect(parsePaceToken('threshold+601s')).toBeNull();
    expect(parsePaceToken('threshold-601s')).toBeNull();
  });

  it('returns a fresh two-field object per call without mutating across calls', () => {
    const first = parsePaceToken('goal+5s');
    const second = parsePaceToken('goal+5s');

    expect(first).toEqual({ base: 'goal', offsetSeconds: 5 });
    expect(second).toEqual(first);
    expect(first).not.toBe(second);
    expect(first).not.toBeNull();

    const token = first as PaceToken;
    expect(Object.keys(token).sort()).toEqual(['base', 'offsetSeconds']);
    expect(typeof token.base).toBe('string');
    expect(Number.isInteger(token.offsetSeconds)).toBe(true);

    token.offsetSeconds = 99;

    expect(parsePaceToken('goal+5s')).toEqual({ base: 'goal', offsetSeconds: 5 });
  });
});

describe('parsePaceToken — invalid input matrix (AC-F02-2)', () => {
  it.each([
    '',
    ' ',
    '   ',
    ' easy_slow',
    'easy_slow ',
    ' easy_slow ',
    '\teasy_slow',
    'easy_slow\n',
    '\neasy_slow',
    'easy_slow+1s\n',
    'easy_slow+1s ',
    'easy_slow+1s\n2',
    'jog',
    'EASY_SLOW',
    'easySlow',
    'Easy_Fast',
    'THRESHOLD+5s',
    'unknown',
    'easy_slow+0s',
    'easy_slow-0s',
    'easy_slow+601s',
    'easy_slow-601s',
    'easy_slow+999s',
    'easy_slow+1000s',
    'easy_slow+1.5s',
    'easy_slow+1.0s',
    'easy_slow+01s',
    'easy_slow+001s',
    'easy_slow-001s',
    'easy_slow+s',
    'easy_slow-s',
    'easy_slow+1m',
    'easy_slow+1S',
    'easy_slow+1',
    'easy_slow1',
    'easy_slow+1 s',
    'easy_slow+ 1s',
    'easy_slow +1s',
    'easy_slow++1s',
    'easy_slow+-1s',
    'easy_slow--1s',
    'easy_slow+1s+1s',
    'easy_slow+1s-1s',
    'easy_slow+1s+',
    '<script>alert(1)</script>',
    'easy_slow;drop',
    'easy_slow\u0000',
    'easy_slow\u0007+1s',
    'easy_slow\u00a0',
    'ｅａｓｙ_ｓｌｏｗ',
    ' '.repeat(501),
    'easy_slow' + ' '.repeat(492),
  ])('returns null for %j', (source) => {
    expect(parsePaceToken(source)).toBeNull();
  });

  it('returns null for every non-string cast without throwing', () => {
    const nonStrings: unknown[] = [
      null,
      undefined,
      0,
      42,
      NaN,
      true,
      false,
      {},
      [],
      ['easy_slow'],
      { base: 'goal', offsetSeconds: 0 },
      Symbol('easy_slow'),
      7n,
      () => 'easy_slow',
    ];

    for (const value of nonStrings) {
      expect(() => parsePaceToken(value as unknown as string)).not.toThrow();
      expect(parsePaceToken(value as unknown as string)).toBeNull();
    }
  });

  it('returns null for a 501-character string and never throws for any length', () => {
    const tooLong = 'easy_slow' + '+1s'.repeat(166);
    expect(tooLong.length).toBeGreaterThan(501);
    expect(parsePaceToken(tooLong)).toBeNull();
    expect(parsePaceToken('a'.repeat(501))).toBeNull();
  });
});
