/**
 * Phase 11 F01 — input validation and synthetic-text acceptance (AC-F01-10,
 * AC-F01-9; REQ-F01-4, REQ-F01-7, REQ-F01-12; DR-131 D, DR-131 G).
 *
 * Invalid `seed`, `startDate` and `weeks` fail closed with a `RangeError` that
 * names the offending argument (never a `TypeError`, never a silent clamp, never
 * a partial dataset); valid boundary values are accepted in the same suite.
 * Every string in the 12-week and 104-week datasets is printable synthetic
 * ASCII with no control character, HTML, URL, email or AI/coach wording.
 */
import { describe, expect, it } from 'vitest';

import { generateDemoData } from '@coach/shared';

import { OTHER_MONDAY, SEED, START_DATE, reviewDataset, twoYearDataset } from './f01-fixtures';

function caught(run: () => unknown): unknown {
  try {
    return run();
  } catch (error) {
    return error;
  }
}

function expectRangeError(run: () => unknown, named: RegExp): void {
  const error = caught(run);
  expect(error).toBeInstanceOf(RangeError);
  expect(error).not.toBeInstanceOf(TypeError);
  expect((error as Error).message).toMatch(named);
}

describe('REQ-F01-4 — invalid seed', () => {
  it('throws RangeError naming seed for non-integer or negative values and accepts 0', () => {
    for (const seed of [1.5, -1, -42, NaN, Infinity, -Infinity, '7', null, undefined]) {
      expectRangeError(
        () =>
          generateDemoData({
            seed: seed as unknown as number,
            startDate: START_DATE,
            weeks: 12,
          }),
        /seed/i,
      );
    }

    expect(() => generateDemoData({ seed: 0, startDate: START_DATE, weeks: 12 })).not.toThrow();
  });
});

describe('REQ-F01-4 — invalid startDate', () => {
  it('throws RangeError naming startDate for malformed or non-Monday dates and accepts a Monday', () => {
    const invalid = [
      '2026-10-06',
      '2026-10-07',
      '2026-10-11',
      '',
      'not-a-date',
      '2026-13-01',
      '2026-02-30',
      '10/05/2026',
      '2026-10-5',
      '2026-10-05T00:00:00Z',
      '2026-10-05 ',
    ];
    for (const startDate of invalid) {
      expectRangeError(
        () =>
          generateDemoData({
            seed: SEED,
            startDate: startDate as unknown as string,
            weeks: 12,
          }),
        /startDate/i,
      );
    }

    expect(() => generateDemoData({ seed: SEED, startDate: START_DATE, weeks: 12 })).not.toThrow();
    expect(() =>
      generateDemoData({ seed: SEED, startDate: OTHER_MONDAY, weeks: 12 }),
    ).not.toThrow();
  });
});

describe('REQ-F01-4 — invalid weeks', () => {
  it('throws RangeError naming weeks outside {12, 104} and accepts both boundary values', () => {
    for (const weeks of [0, 1, 11, 13, 52, 103, 105, 12.5, NaN, Infinity, '12', null, undefined]) {
      expectRangeError(
        () =>
          generateDemoData({
            seed: SEED,
            startDate: START_DATE,
            weeks: weeks as unknown as 12,
          }),
        /weeks/i,
      );
    }

    expect(() => generateDemoData({ seed: SEED, startDate: START_DATE, weeks: 12 })).not.toThrow();
    expect(() => generateDemoData({ seed: SEED, startDate: START_DATE, weeks: 104 })).not.toThrow();
  });
});

describe('REQ-F01-12 — synthetic-only text', () => {
  it('contains only printable ASCII with no control character, HTML, URL, email or AI/coach wording', () => {
    const forbidden: ReadonlyArray<readonly [string, RegExp]> = [
      ['html', /<\/?[a-zA-Z!][^>]*>/],
      ['url', /https?:\/\/|\/\/[a-z0-9-]+\.[a-z]{2,}|www\.[a-z0-9-]+/i],
      ['email', /[\w.+-]+@[\w-]+\.[a-z]{2,}/i],
      ['ai wording', /\b(?:ai|llm|gpt|chatgpt|openai|coach)\b/i],
      ['script', /javascript:/i],
    ];

    for (const data of [reviewDataset(), twoYearDataset()]) {
      const strings: string[] = [];
      const walk = (value: unknown): void => {
        if (typeof value === 'string') {
          strings.push(value);
          return;
        }
        if (Array.isArray(value)) {
          value.forEach(walk);
          return;
        }
        if (value !== null && typeof value === 'object') {
          Object.values(value as Record<string, unknown>).forEach(walk);
        }
      };
      walk(data);

      expect(strings.length).toBeGreaterThan(100);
      for (const value of strings) {
        expect(/^[\x20-\x7E]*$/.test(value), `non-printable ASCII: ${JSON.stringify(value)}`).toBe(
          true,
        );
        for (const [label, pattern] of forbidden) {
          expect(pattern.test(value), `${label} in ${JSON.stringify(value)}`).toBe(false);
        }
      }
    }
  });
});
