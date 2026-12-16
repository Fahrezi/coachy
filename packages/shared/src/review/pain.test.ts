import { describe, expect, it } from 'vitest';

import * as barrel from '../index';
import { REVIEW_CONFIG } from './config';
import { PAIN_CHARACTERS, PAIN_EFFECTS } from './enums';
import type { PainLabel } from './enums';
import { derivePainLevel } from './pain';
import type { PainEntryLike, PainLevel } from './pain';

interface PainCase {
  label: string;
  entry: PainEntryLike;
  expected: PainLevel;
}

/** The Review §2.2 derived-pain table, row by row (AC-F08-1). */
const PAIN_TABLE: readonly PainCase[] = [
  {
    label: 'severity 3, ache, effect none',
    entry: { severity: 3, character: 'ache', effect: 'none' },
    expected: 'niggle',
  },
  {
    label: 'severity 4, effect none',
    entry: { severity: 4, character: 'ache', effect: 'none' },
    expected: 'pain',
  },
  {
    label: 'severity 2, sharp',
    entry: { severity: 2, character: 'sharp', effect: 'none' },
    expected: 'pain',
  },
  {
    label: 'severity 1, effect slowed',
    entry: { severity: 1, character: 'tightness', effect: 'slowed' },
    expected: 'pain',
  },
  {
    label: 'severity 2, effect stopped',
    entry: { severity: 2, character: 'stiffness', effect: 'stopped' },
    expected: 'pain',
  },
  {
    label: 'severity 1, burning',
    entry: { severity: 1, character: 'burning', effect: 'none' },
    expected: 'pain',
  },
  {
    label: 'severity 3, effect changed_form',
    entry: { severity: 3, character: 'ache', effect: 'changed_form' },
    expected: 'niggle',
  },
  {
    label: 'severity 0, effect none',
    entry: { severity: 0, character: 'ache', effect: 'none' },
    expected: 'niggle',
  },
];

describe('derivePainLevel', () => {
  it.each(PAIN_TABLE)('$label -> $expected', ({ entry, expected }) => {
    expect(derivePainLevel([entry])).toBe(expected);
  });

  it('derives none for an empty entry list', () => {
    expect(derivePainLevel([])).toBe('none');
  });

  it('returns a PainLabel value (PainLevel is PainLabel)', () => {
    const label: PainLabel = derivePainLevel([{ severity: 5, effect: 'none' }]);
    const level: PainLevel = label;
    expect(level).toBe('pain');
  });

  it('never escalates on a missing or null character', () => {
    expect(derivePainLevel([{ severity: 3, effect: 'none' }])).toBe('niggle');
    expect(derivePainLevel([{ severity: 3, character: undefined, effect: 'none' }])).toBe('niggle');
    expect(derivePainLevel([{ severity: 3, character: null, effect: 'none' }])).toBe('niggle');
    expect(derivePainLevel([{ severity: 3, character: null, effect: 'changed_form' }])).toBe(
      'niggle',
    );
    // The severity rule still applies when the character is absent.
    expect(derivePainLevel([{ severity: 4, character: null, effect: 'none' }])).toBe('pain');
  });

  it('escalates when one entry among several triggers, whatever its position', () => {
    const quiet: PainEntryLike = { severity: 1, character: 'ache', effect: 'none' };
    const loud: PainEntryLike = { severity: 2, character: 'sharp', effect: 'none' };

    expect(derivePainLevel([loud, quiet, quiet])).toBe('pain');
    expect(derivePainLevel([quiet, loud, quiet])).toBe('pain');
    expect(derivePainLevel([quiet, quiet, loud])).toBe('pain');
    expect(derivePainLevel([quiet, quiet, quiet])).toBe('niggle');
  });

  it('splits the severity boundary at REVIEW_CONFIG.pain.painSeverityMin', () => {
    const threshold = REVIEW_CONFIG.pain.painSeverityMin;
    expect(threshold).toBe(4);

    expect(derivePainLevel([{ severity: threshold - 1, effect: 'none' }])).toBe('niggle');
    expect(derivePainLevel([{ severity: threshold, effect: 'none' }])).toBe('pain');
  });

  it('escalates on exactly the documented characters (sharp, burning)', () => {
    const escalating = PAIN_CHARACTERS.filter(
      (character) => derivePainLevel([{ severity: 0, character, effect: 'none' }]) === 'pain',
    );

    expect(escalating).toEqual(['sharp', 'burning']);
  });

  it('escalates on exactly the documented effects (slowed, stopped)', () => {
    const escalating = PAIN_EFFECTS.filter(
      (effect) => derivePainLevel([{ severity: 0, character: null, effect }]) === 'pain',
    );

    expect(escalating).toEqual(['slowed', 'stopped']);
  });

  it('ignores area, side, when and the user label', () => {
    const withExtras = {
      area: 'knee',
      side: 'left',
      when: 'next_morning',
      painLabel: 'pain',
      severity: 2,
      character: 'ache',
      effect: 'none',
    };

    expect(derivePainLevel([withExtras])).toBe('niggle');
  });

  it('does not mutate the entry list or its entries', () => {
    const original: PainEntryLike[] = [
      { severity: 2, character: 'ache', effect: 'none' },
      { severity: 1, character: null, effect: 'slowed' },
    ];
    const copy = original.map((entry) => ({ ...entry }));
    const frozen = Object.freeze(original.map((entry) => Object.freeze({ ...entry })));

    expect(derivePainLevel(frozen)).toBe('pain');
    expect(frozen).toEqual(copy);
    expect(Object.isFrozen(frozen)).toBe(true);
  });

  it('never throws for odd severity values and trusts the typed input', () => {
    expect(derivePainLevel([{ severity: Number.NaN, character: null, effect: 'none' }])).toBe(
      'niggle',
    );
    expect(derivePainLevel([{ severity: -5, character: null, effect: 'none' }])).toBe('niggle');
    expect(derivePainLevel([{ severity: 4.5, character: null, effect: 'none' }])).toBe('pain');
    expect(
      derivePainLevel([{ severity: Number.POSITIVE_INFINITY, character: null, effect: 'none' }]),
    ).toBe('pain');
    expect(derivePainLevel([{ severity: 0, effect: 'none' }])).toBe('niggle');
  });

  it('is re-exported from the barrel as the same binding', () => {
    expect(barrel.derivePainLevel).toBe(derivePainLevel);
    expect(barrel.derivePainLevel([])).toBe('none');
  });
});
