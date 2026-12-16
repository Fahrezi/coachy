/**
 * F08 — `derivePainLevel` acceptance tests (REQ-F08-2, REQ-F08-3; AC-F08-1,
 * AC-F08-2, AC-F08-3).
 *
 * Written from the feature card and `COACH_APP_REVIEW_SPEC.md` §2.2 before
 * reading `packages/shared/src/review/pain.ts`. The §2.2 table and the two
 * escalating id sets live in `./f08-fixtures` and are never derived from the
 * implementation.
 */
import { describe, expect, it } from 'vitest';

import * as painModule from '../../../packages/shared/src/review/pain';
import {
  PAIN_TABLE_ROWS,
  REVIEW_CONFIG_SPEC,
  SPEC_ESCALATING_CHARACTERS,
  SPEC_ESCALATING_EFFECTS,
  SPEC_PAIN_CHARACTERS,
  SPEC_PAIN_EFFECTS,
  SPEC_PAIN_SEVERITY_MIN,
  expectedPainLevel,
} from './f08-fixtures';
import type { PainEntrySample, PainLevelName } from './f08-fixtures';

const LEVELS: readonly PainLevelName[] = ['none', 'niggle', 'pain'];

const QUIET_ENTRY: PainEntrySample = { severity: 2, character: 'ache', effect: 'none' };

/** A non-escalating entry whose area/side/when/label vary per call. */
function quietEntry(index: number): PainEntrySample {
  return {
    severity: 1 + (index % 3),
    character: 'tightness',
    effect: 'none',
    area: ['knee', 'shin', 'calf', 'ankle'][index % 4],
    side: ['left', 'right', 'both'][index % 3],
    when: ['before', 'during', 'after', 'next_morning'][index % 4],
    painLabel: 'niggle',
  };
}

describe('AC-F08-1 — the §2.2 derived pain table matches exactly', () => {
  it.each(PAIN_TABLE_ROWS.map((row) => [row.name, row] as const))('%s', (_name, row) => {
    expect(painModule.derivePainLevel(row.entries)).toBe(row.expected);
    // The oracle and the card's expectation agree (test-of-the-test guard).
    expect(expectedPainLevel(row.entries)).toBe(row.expected);
  });

  it("the card's four acceptance rows are literally pinned (3 ache none, 4, 2 sharp, slowed)", () => {
    expect(painModule.derivePainLevel([{ severity: 3, character: 'ache', effect: 'none' }])).toBe(
      'niggle',
    );
    expect(painModule.derivePainLevel([{ severity: 4, character: 'ache', effect: 'none' }])).toBe(
      'pain',
    );
    expect(painModule.derivePainLevel([{ severity: 2, character: 'sharp', effect: 'none' }])).toBe(
      'pain',
    );
    expect(painModule.derivePainLevel([{ severity: 1, character: 'ache', effect: 'slowed' }])).toBe(
      'pain',
    );
  });

  it('the spec threshold and late threshold values the impl reads are the §6.3 ones', () => {
    expect(SPEC_PAIN_SEVERITY_MIN).toBe(REVIEW_CONFIG_SPEC.pain.painSeverityMin);
    expect(SPEC_PAIN_SEVERITY_MIN).toBe(4);
  });
});

describe('AC-F08-1 — severity threshold boundary and id sets', () => {
  it('severity 3 is not pain and severity 4 is pain, for every non-escalating character/effect', () => {
    for (const character of SPEC_PAIN_CHARACTERS) {
      for (const effect of SPEC_PAIN_EFFECTS) {
        const atThree = painModule.derivePainLevel([
          { severity: SPEC_PAIN_SEVERITY_MIN - 1, character, effect },
        ]);
        const atFour = painModule.derivePainLevel([
          { severity: SPEC_PAIN_SEVERITY_MIN, character, effect },
        ]);

        expect(atThree, `severity 3, ${character}/${effect}`).toBe(
          expectedPainLevel([{ severity: 3, character, effect }]),
        );
        expect(atFour, `severity 4, ${character}/${effect}`).toBe('pain');
      }
    }
  });

  it('exactly sharp and burning escalate on the character alone (severity 0, effect none)', () => {
    const escalating = SPEC_PAIN_CHARACTERS.filter(
      (character) =>
        painModule.derivePainLevel([{ severity: 0, character, effect: 'none' }]) === 'pain',
    );
    expect(escalating.sort()).toEqual([...SPEC_ESCALATING_CHARACTERS].sort());
    expect(escalating).toEqual(['burning', 'sharp']);
  });

  it('exactly slowed and stopped escalate on the effect alone (severity 0, character ache)', () => {
    const escalating = SPEC_PAIN_EFFECTS.filter(
      (effect) =>
        painModule.derivePainLevel([{ severity: 0, character: 'ache', effect }]) === 'pain',
    );
    expect(escalating.sort()).toEqual([...SPEC_ESCALATING_EFFECTS].sort());
    expect(escalating).toEqual(['slowed', 'stopped']);
  });

  it('an unknown character or effect string never escalates on its own', () => {
    expect(
      painModule.derivePainLevel([{ severity: 3, character: 'stabbing', effect: 'none' }]),
    ).toBe('niggle');
    expect(
      painModule.derivePainLevel([{ severity: 3, character: 'ache', effect: 'ignored' }]),
    ).toBe('niggle');
    expect(painModule.derivePainLevel([{ severity: 3, character: '', effect: '' }])).toBe('niggle');
  });
});

describe('AC-F08-2 — empty, missing character, composition and non-mutation', () => {
  it('returns none only for an empty list', () => {
    expect(painModule.derivePainLevel([])).toBe('none');
    expect(painModule.derivePainLevel([QUIET_ENTRY])).toBe('niggle');
  });

  it('a missing, undefined or null character never triggers pain', () => {
    expect(painModule.derivePainLevel([{ severity: 3, effect: 'none' }])).toBe('niggle');
    expect(
      painModule.derivePainLevel([{ severity: 3, character: undefined, effect: 'none' }]),
    ).toBe('niggle');
    expect(painModule.derivePainLevel([{ severity: 3, character: null, effect: 'none' }])).toBe(
      'niggle',
    );
    expect(painModule.derivePainLevel([{ severity: 2, effect: 'changed_form' }])).toBe('niggle');
  });

  it('the severity and effect rules still fire when the character is null or missing', () => {
    expect(painModule.derivePainLevel([{ severity: 4, character: null, effect: 'none' }])).toBe(
      'pain',
    );
    expect(painModule.derivePainLevel([{ severity: 1, effect: 'stopped' }])).toBe('pain');
    expect(painModule.derivePainLevel([{ severity: 1, character: null, effect: 'slowed' }])).toBe(
      'pain',
    );
  });

  it('one triggering entry among three non-triggering ones is pain at every position', () => {
    const triggers: PainEntrySample[] = [
      { severity: 4, character: 'ache', effect: 'none' },
      { severity: 0, character: 'sharp', effect: 'none' },
      { severity: 0, character: 'burning', effect: 'none' },
      { severity: 0, character: 'ache', effect: 'slowed' },
      { severity: 0, character: 'ache', effect: 'stopped' },
    ];

    for (const trigger of triggers) {
      for (const position of [0, 1, 2]) {
        const entries = [quietEntry(0), quietEntry(1), quietEntry(2)];
        entries[position] = trigger;
        expect(
          painModule.derivePainLevel(entries),
          `trigger at position ${position}: ${JSON.stringify(trigger)}`,
        ).toBe('pain');
      }
    }
  });

  it('three quiet entries stay niggle, and entry order never changes the answer', () => {
    const quiet = [quietEntry(0), quietEntry(1), quietEntry(2)];
    expect(painModule.derivePainLevel(quiet)).toBe('niggle');

    const withTrigger = [quietEntry(0), { severity: 5, effect: 'none' }, quietEntry(2)];
    expect(painModule.derivePainLevel(withTrigger)).toBe('pain');
    expect(painModule.derivePainLevel([...withTrigger].reverse())).toBe('pain');
    expect(painModule.derivePainLevel([...quiet].reverse())).toBe('niggle');
  });

  it('area, side, when and the user label are ignored', () => {
    const labelled: PainEntrySample = {
      severity: 3,
      character: 'ache',
      effect: 'none',
      area: 'knee',
      side: 'left',
      when: 'during',
      painLabel: 'pain',
    };
    expect(painModule.derivePainLevel([labelled])).toBe('niggle');

    const withoutLabels: PainEntrySample = { severity: 3, character: 'ache', effect: 'none' };
    expect(painModule.derivePainLevel([withoutLabels])).toBe('niggle');
  });

  it('does not mutate the input array or its entries (deep-frozen input is accepted)', () => {
    const entries: PainEntrySample[] = [
      Object.freeze({ severity: 3, character: 'ache', effect: 'none', area: 'knee' }),
      Object.freeze({ severity: 0, character: 'sharp', effect: 'none', side: 'left' }),
      Object.freeze({ severity: 1, character: null, effect: 'slowed', when: 'after' }),
    ];
    Object.freeze(entries);
    const snapshot = JSON.parse(JSON.stringify(entries)) as unknown;

    expect(painModule.derivePainLevel(entries)).toBe('pain');
    expect(entries).toHaveLength(3);
    expect(entries.map((entry) => JSON.stringify(entry))).toEqual(
      (snapshot as PainEntrySample[]).map((entry) => JSON.stringify(entry)),
    );
    expect(entries[0]).toEqual({ severity: 3, character: 'ache', effect: 'none', area: 'knee' });
  });

  it('accepts a readonly array type (no reliance on array identity)', () => {
    const entries = Object.freeze([
      Object.freeze({ severity: 2, character: 'tightness', effect: 'none' }),
    ]) as readonly PainEntrySample[];
    expect(painModule.derivePainLevel(entries)).toBe('niggle');
  });
});

describe('AC-F08-2 failure modes — never throws, always a valid level', () => {
  it('never throws for NaN, negative, fractional or infinite severities', () => {
    const severities: number[] = [
      Number.NaN,
      -5,
      -0.5,
      0,
      3,
      3.999,
      4,
      4.5,
      10,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ];

    for (const severity of severities) {
      let level: PainLevelName | undefined;
      expect(
        () => {
          level = painModule.derivePainLevel([{ severity, character: 'ache', effect: 'none' }]);
        },
        `severity ${String(severity)} threw`,
      ).not.toThrow();
      expect(LEVELS, `severity ${String(severity)} returned ${String(level)}`).toContain(level);
      expect(level, `severity ${String(severity)}`).toBe(
        expectedPainLevel([{ severity, character: 'ache', effect: 'none' }]),
      );
    }

    // The specific boundaries the arithmetic implies.
    expect(painModule.derivePainLevel([{ severity: Number.NaN, effect: 'none' }])).toBe('niggle');
    expect(painModule.derivePainLevel([{ severity: -5, effect: 'none' }])).toBe('niggle');
    expect(painModule.derivePainLevel([{ severity: 4.5, effect: 'none' }])).toBe('pain');
    expect(
      painModule.derivePainLevel([{ severity: Number.POSITIVE_INFINITY, effect: 'none' }]),
    ).toBe('pain');
    expect(
      painModule.derivePainLevel([{ severity: Number.NEGATIVE_INFINITY, effect: 'none' }]),
    ).toBe('niggle');
  });

  it('always returns one of the three exact level strings', () => {
    const samples: PainEntrySample[][] = [
      [],
      [{ severity: 0, effect: 'none' }],
      [{ severity: 10, character: 'sharp', effect: 'stopped' }],
      [{ severity: 3, character: 'ache', effect: 'changed_form' }],
    ];

    for (const entries of samples) {
      const level = painModule.derivePainLevel(entries);
      expect(typeof level).toBe('string');
      expect(LEVELS).toContain(level);
    }
  });

  it('exports only derivePainLevel at runtime (types are erased)', () => {
    expect(Object.keys(painModule)).toEqual(['derivePainLevel']);
  });
});
