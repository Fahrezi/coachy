/**
 * F07 — Review enum constants acceptance tests (REQ-F07-1, REQ-F07-3,
 * REQ-F07-4, REQ-F07-7; AC-F07-1, AC-F07-3, AC-F07-6).
 *
 * Written from the feature card and `COACH_APP_REVIEW_SPEC.md` §2.1-§2.3,
 * §3.2-§3.4 before reading `packages/shared/src/review/enums.ts`. All expected
 * lists live in `./f07-fixtures` and are never imported from the implementation.
 */
import { describe, expect, it } from 'vitest';

import * as enums from '../../../packages/shared/src/review/enums';
import {
  BODY_AREAS,
  CHALLENGE_IDS,
  COMPLETION_REASONS,
  COMPLETION_VALUES,
  ENUMS_CONSTANTS,
  ENUMS_RUNTIME_EXPORTS,
  ENUMS_SCHEMAS,
  EXPECTED_ENUMS_VERSION,
  EXTRA_SETS_POSSIBLE_VALUES,
  FELT_STRENGTH_IDS,
  FELT_STRENGTH_VALUES,
  LEG_SORENESS_VALUES,
  NEXT_DAY_AREAS,
  PAIN_CHARACTERS,
  PAIN_EFFECTS,
  PAIN_LABELS,
  PAIN_SIDES,
  PAIN_WHEN,
  REPS_IN_RESERVE_VALUES,
  REVIEW_ENUMS_KEYS,
  REVIEW_ENUMS_LIST_MAP,
  RPE_DESCRIPTORS,
  RPE_DESCRIPTOR_IDS,
  STRENGTH_CHALLENGE_IDS,
  STRENGTH_DIFFICULTY_VALUES,
  STRENGTH_FORM_VALUES,
  TANK_VALUES,
  expectedDescribeRpe,
} from './f07-fixtures';

describe('REQ-F07-1 / AC-F07-1 — exact enum ids, order and values', () => {
  it('exports REVIEW_ENUMS_SCHEMA_VERSION === 1', () => {
    expect(enums.REVIEW_ENUMS_SCHEMA_VERSION).toBe(EXPECTED_ENUMS_VERSION);
    expect(enums.REVIEW_ENUMS_SCHEMA_VERSION).toBe(1);
  });

  it('exports the 21 contracted runtime constants and no other constants', () => {
    const missing = ENUMS_CONSTANTS.filter((name) => !(name in enums));
    expect(missing).toEqual([]);
  });

  it('FELT_STRENGTH_VALUES and FELT_STRENGTH_IDS match §2.1 exactly (index-aligned)', () => {
    expect(enums.FELT_STRENGTH_VALUES).toEqual([...FELT_STRENGTH_VALUES]);
    expect(enums.FELT_STRENGTH_IDS).toEqual([...FELT_STRENGTH_IDS]);
    expect(enums.FELT_STRENGTH_VALUES).toHaveLength(enums.FELT_STRENGTH_IDS.length);
  });

  it('RPE_DESCRIPTORS matches §2.1 exactly, in order, covering 1-10 once', () => {
    expect(enums.RPE_DESCRIPTORS).toEqual(RPE_DESCRIPTORS.map((entry) => ({ ...entry })));
    const ids = enums.RPE_DESCRIPTORS.map((entry) => entry.id);
    expect(ids).toEqual([...RPE_DESCRIPTOR_IDS]);

    const seen = new Map<number, string>();
    for (const entry of enums.RPE_DESCRIPTORS) {
      expect(Number.isInteger(entry.min)).toBe(true);
      expect(Number.isInteger(entry.max)).toBe(true);
      expect(entry.min).toBeLessThanOrEqual(entry.max);
      for (let rpe = entry.min; rpe <= entry.max; rpe += 1) {
        expect(seen.has(rpe), `RPE ${rpe} covered more than once`).toBe(false);
        seen.set(rpe, entry.id);
      }
    }
    expect([...seen.keys()].sort((a, b) => a - b)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('BODY_AREAS is exactly the 13 §2.2 ids in order', () => {
    expect(enums.BODY_AREAS).toEqual([...BODY_AREAS]);
    expect(enums.BODY_AREAS).toHaveLength(13);
  });

  it('PAIN_SIDES, PAIN_CHARACTERS, PAIN_WHEN, PAIN_EFFECTS and PAIN_LABELS match §2.2', () => {
    expect(enums.PAIN_SIDES).toEqual([...PAIN_SIDES]);
    expect(enums.PAIN_CHARACTERS).toEqual([...PAIN_CHARACTERS]);
    expect(enums.PAIN_WHEN).toEqual([...PAIN_WHEN]);
    expect(enums.PAIN_EFFECTS).toEqual([...PAIN_EFFECTS]);
    expect(enums.PAIN_LABELS).toEqual([...PAIN_LABELS]);
  });

  it('COMPLETION_VALUES (5) and COMPLETION_REASONS (10) match §2.1 order', () => {
    expect(enums.COMPLETION_VALUES).toEqual([...COMPLETION_VALUES]);
    expect(enums.COMPLETION_VALUES).toHaveLength(5);
    expect(enums.COMPLETION_REASONS).toEqual([...COMPLETION_REASONS]);
    expect(enums.COMPLETION_REASONS).toHaveLength(10);
  });

  it('CHALLENGE_IDS is exactly the 16 §2.3 ids in table order', () => {
    expect(enums.CHALLENGE_IDS).toEqual([...CHALLENGE_IDS]);
    expect(enums.CHALLENGE_IDS).toHaveLength(16);
    expect(enums.CHALLENGE_IDS[0]).toBe('legs_heavy');
    expect(enums.CHALLENGE_IDS[15]).toBe('other');
  });

  it('STRENGTH_CHALLENGE_IDS is exactly the 12 §3.3 ids in order', () => {
    expect(enums.STRENGTH_CHALLENGE_IDS).toEqual([...STRENGTH_CHALLENGE_IDS]);
    expect(enums.STRENGTH_CHALLENGE_IDS).toHaveLength(12);
    expect(enums.STRENGTH_CHALLENGE_IDS[0]).toBe('low_energy');
    expect(enums.STRENGTH_CHALLENGE_IDS[11]).toBe('other');
  });

  it('TANK_VALUES, LEG_SORENESS_VALUES, STRENGTH_FORM_VALUES and STRENGTH_DIFFICULTY_VALUES match', () => {
    expect(enums.TANK_VALUES).toEqual([...TANK_VALUES]);
    expect(enums.LEG_SORENESS_VALUES).toEqual([...LEG_SORENESS_VALUES]);
    expect(enums.STRENGTH_FORM_VALUES).toEqual([...STRENGTH_FORM_VALUES]);
    expect(enums.STRENGTH_DIFFICULTY_VALUES).toEqual([...STRENGTH_DIFFICULTY_VALUES]);
  });

  it('NEXT_DAY_AREAS, REPS_IN_RESERVE_VALUES and EXTRA_SETS_POSSIBLE_VALUES match §3.2/§3.4', () => {
    expect(enums.NEXT_DAY_AREAS).toEqual([...NEXT_DAY_AREAS]);
    expect(enums.NEXT_DAY_AREAS).toHaveLength(5);
    expect(enums.REPS_IN_RESERVE_VALUES).toEqual([...REPS_IN_RESERVE_VALUES]);
    expect(enums.EXTRA_SETS_POSSIBLE_VALUES).toEqual([...EXTRA_SETS_POSSIBLE_VALUES]);
  });

  it('no list contains a duplicate entry', () => {
    for (const name of ENUMS_CONSTANTS) {
      if (name === 'REVIEW_ENUMS_SCHEMA_VERSION') {
        continue;
      }
      const list = enums[name] as readonly unknown[];
      expect(Array.isArray(list), `${name} must be an array`).toBe(true);
      const serialised = list.map((entry) =>
        typeof entry === 'object' && entry !== null ? JSON.stringify(entry) : String(entry),
      );
      expect(new Set(serialised).size, `${name} contains duplicates`).toBe(list.length);
    }
  });
});

describe('REQ-F07-3 / AC-F07-3 — describeRpe boundary table', () => {
  it('maps every integer 1-10 to the §2.1 descriptor', () => {
    expect(enums.describeRpe(1)).toBe('very_easy');
    expect(enums.describeRpe(2)).toBe('very_easy');
    expect(enums.describeRpe(3)).toBe('easy');
    expect(enums.describeRpe(4)).toBe('easy');
    expect(enums.describeRpe(5)).toBe('moderate');
    expect(enums.describeRpe(6)).toBe('moderate');
    expect(enums.describeRpe(7)).toBe('hard');
    expect(enums.describeRpe(8)).toBe('hard');
    expect(enums.describeRpe(9)).toBe('very_hard');
    expect(enums.describeRpe(10)).toBe('maximal');
  });

  it('agrees with the independent descriptor table for every integer 1-10', () => {
    for (let rpe = 1; rpe <= 10; rpe += 1) {
      expect(enums.describeRpe(rpe), `rpe ${rpe}`).toBe(expectedDescribeRpe(rpe));
    }
  });

  it('returns null for out-of-range values (0, 11, -1, 100)', () => {
    for (const value of [0, 11, -1, -10, 100, 1e6, Number.MAX_SAFE_INTEGER]) {
      expect(enums.describeRpe(value), `describeRpe(${value})`).toBeNull();
    }
  });

  it('returns null for non-integers and non-finite numbers', () => {
    for (const value of [
      5.5,
      1.5,
      0.5,
      9.999,
      10.5,
      Number.NaN,
      Number.POSITIVE_INFINITY,
      Number.NEGATIVE_INFINITY,
    ]) {
      expect(enums.describeRpe(value), `describeRpe(${String(value)})`).toBeNull();
    }
  });

  it('never throws and returns null for non-number garbage', () => {
    for (const value of [
      undefined,
      null,
      true,
      false,
      '5',
      'moderate',
      '',
      [],
      [5],
      {},
      { valueOf: () => 5 },
      () => 5,
    ]) {
      expect(() => enums.describeRpe(value as unknown as number)).not.toThrow();
      expect(
        enums.describeRpe(value as unknown as number),
        `describeRpe(${String(value)})`,
      ).toBeNull();
    }
  });
});

describe('REQ-F07-4 / AC-F07-6 — versioned frozen REVIEW_ENUMS bundle', () => {
  it('has schemaVersion 1 and exactly the 20 contracted keys', () => {
    expect(enums.REVIEW_ENUMS.schemaVersion).toBe(1);
    expect(Object.keys(enums.REVIEW_ENUMS).sort()).toEqual([...REVIEW_ENUMS_KEYS].sort());
    expect(Object.keys(enums.REVIEW_ENUMS)).toHaveLength(20);
  });

  it('is frozen at runtime', () => {
    expect(Object.isFrozen(enums.REVIEW_ENUMS)).toBe(true);
    const bundle = enums.REVIEW_ENUMS as unknown as Record<string, unknown>;
    try {
      bundle.schemaVersion = 2;
    } catch {
      // strict-mode assignment to a frozen object throws; either way it must not change
    }
    try {
      bundle.extra = true;
    } catch {
      // ignore
    }
    expect(enums.REVIEW_ENUMS.schemaVersion).toBe(1);
    expect(Object.keys(enums.REVIEW_ENUMS).sort()).toEqual([...REVIEW_ENUMS_KEYS].sort());
  });

  it('mirrors every top-level list by identity (no copies, no drift)', () => {
    const bundle = enums.REVIEW_ENUMS as unknown as Record<string, unknown>;
    for (const [bundleKey, exportName] of Object.entries(REVIEW_ENUMS_LIST_MAP)) {
      expect(bundle[bundleKey], `REVIEW_ENUMS.${bundleKey}`).toBe(
        enums[exportName as keyof typeof enums],
      );
    }
  });

  it('feltStrength is one of the two exported felt-strength lists (card-ambiguous key)', () => {
    // REQ-F07-4 names `feltStrength` without stating values vs ids; the
    // translation map is keyed by ids (REQ-F07-5). Both exported lists are
    // valid; the chosen binding is recorded as a QA note.
    expect([enums.FELT_STRENGTH_IDS, enums.FELT_STRENGTH_VALUES]).toContain(
      enums.REVIEW_ENUMS.feltStrength,
    );
    expect(enums.REVIEW_ENUMS.feltStrength.length).toBe(5);
  });
});

describe('REQ-F07-2/REQ-F07-7 — enums module export surface', () => {
  it('exports exactly the 44 contracted runtime symbols (no leaked helpers)', () => {
    expect(Object.keys(enums).sort()).toEqual([...ENUMS_RUNTIME_EXPORTS].sort());
    expect(ENUMS_SCHEMAS).toHaveLength(21);
    expect(ENUMS_RUNTIME_EXPORTS).toHaveLength(44);
  });

  it('does not re-declare or re-export the F04 strength schemas', () => {
    expect('strengthTemplateSchema' in enums).toBe(false);
    expect('strengthSkipReasonSchema' in enums).toBe(false);
  });
});
