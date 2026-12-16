/**
 * F07 — English translation acceptance tests (REQ-F07-5; AC-F07-2, AC-F07-5,
 * AC-F07-6, AC-F07-8).
 *
 * Exhaustive coverage (`Object.keys` equality with the enum ids), verbatim
 * §2.3 labels and tips, spec-printed §2.1/§2.2 labels, and text hygiene (no
 * markup, no control characters, ≤ 200 characters). Written from the feature
 * card and `COACH_APP_REVIEW_SPEC.md` §2.1-§2.3, §3.2-§3.4, §4 before reading
 * `packages/shared/src/review/translation.en.ts`.
 */
import { describe, expect, it } from 'vitest';

import { REVIEW_TRANSLATION_EN } from '../../../packages/shared/src/review/translation.en';
import {
  CHALLENGE_TABLE,
  SPEC_FELT_STRENGTH_LABELS,
  SPEC_LEG_SORENESS_LABELS,
  SPEC_PAIN_LABELS,
  SPEC_RPE_LABELS,
  SPEC_TANK_LABELS,
  TRANSLATION_ENUM_IDS,
  TRANSLATION_MAPS,
  TRANSLATION_TOP_KEYS,
  hasControlChar,
} from './f07-fixtures';

const translation = REVIEW_TRANSLATION_EN as unknown as Record<string, unknown>;

function mapOf(name: string): Record<string, unknown> {
  const value = translation[name];
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new Error(`REVIEW_TRANSLATION_EN.${name} must be a plain object map`);
  }
  return value as Record<string, unknown>;
}

describe('REQ-F07-5 / AC-F07-5 — exhaustive, exact translation coverage', () => {
  it('carries schemaVersion 1, locale "en" and exactly the 17 contracted maps', () => {
    expect(REVIEW_TRANSLATION_EN.schemaVersion).toBe(1);
    expect(REVIEW_TRANSLATION_EN.locale).toBe('en');
    expect(Object.keys(translation).sort()).toEqual([...TRANSLATION_TOP_KEYS].sort());
    expect(TRANSLATION_MAPS).toHaveLength(17);
  });

  it('each map is a non-array object with exactly its enum ids as keys (no extra, none missing)', () => {
    for (const mapName of TRANSLATION_MAPS) {
      const map = mapOf(mapName);
      const expectedIds = [...TRANSLATION_ENUM_IDS[mapName]].sort();
      expect(Object.keys(map).sort(), `REVIEW_TRANSLATION_EN.${mapName} keys`).toEqual(expectedIds);
    }
  });

  it('legSoreness is keyed by the four string ids "0".."3"', () => {
    expect(Object.keys(mapOf('legSoreness')).sort()).toEqual(['0', '1', '2', '3']);
  });

  it('every label is a non-empty trimmed string', () => {
    for (const mapName of TRANSLATION_MAPS) {
      const map = mapOf(mapName);
      for (const [key, value] of Object.entries(map)) {
        if (mapName === 'challenges') {
          const entry = value as { label?: unknown };
          expect(typeof entry.label, `challenges.${key}.label`).toBe('string');
          const label = entry.label as string;
          expect(label.length, `challenges.${key}.label empty`).toBeGreaterThan(0);
          expect(label, `challenges.${key}.label trimmed`).toBe(label.trim());
        } else {
          expect(typeof value, `${mapName}.${key}`).toBe('string');
          const label = value as string;
          expect(label.length, `${mapName}.${key} empty`).toBeGreaterThan(0);
          expect(label, `${mapName}.${key} trimmed`).toBe(label.trim());
        }
      }
    }
  });

  it('every challenge has a non-empty tip and the 15 spec tips are present; other has tip null', () => {
    const challenges = mapOf('challenges');
    let tips = 0;
    for (const [id, value] of Object.entries(challenges)) {
      const entry = value as Record<string, unknown>;
      expect(Object.keys(entry).sort(), `challenges.${id} keys`).toEqual(['label', 'tip']);
      if (id === 'other') {
        expect(entry.tip, 'challenges.other.tip').toBeNull();
      } else {
        expect(typeof entry.tip, `challenges.${id}.tip`).toBe('string');
        const tip = entry.tip as string;
        expect(tip.length, `challenges.${id}.tip empty`).toBeGreaterThan(0);
        expect(tip, `challenges.${id}.tip trimmed`).toBe(tip.trim());
        tips += 1;
      }
    }
    expect(tips).toBe(15);
  });

  it('strengthChallenges holds plain label strings and carries no tip field', () => {
    const strengthChallenges = mapOf('strengthChallenges');
    for (const [id, value] of Object.entries(strengthChallenges)) {
      expect(typeof value, `strengthChallenges.${id} must be a plain label string`).toBe('string');
      expect((value as string).trim(), `strengthChallenges.${id} trimmed`).toBe(value);
      expect((value as string).length, `strengthChallenges.${id} empty`).toBeGreaterThan(0);
    }
  });
});

describe('AC-F07-2 — §2.3 challenge labels and tips are verbatim', () => {
  it('every challenge label and tip equals the spec table exactly', () => {
    const challenges = mapOf('challenges');
    expect(Object.keys(challenges).sort()).toEqual(CHALLENGE_TABLE.map((entry) => entry.id).sort());
    for (const row of CHALLENGE_TABLE) {
      const entry = challenges[row.id] as { label: string; tip: string | null };
      expect(entry.label, `challenges.${row.id}.label`).toBe(row.label);
      expect(entry.tip, `challenges.${row.id}.tip`).toBe(row.tip);
    }
  });

  it('other is exactly { label: "Other (use the note)", tip: null }', () => {
    expect(mapOf('challenges').other).toEqual({ label: 'Other (use the note)', tip: null });
  });

  it('the 15 non-empty tips are distinct and each equals its spec cell', () => {
    const challenges = mapOf('challenges');
    const tips = Object.entries(challenges)
      .filter(([id]) => id !== 'other')
      .map(([, value]) => (value as { tip: string }).tip);
    expect(new Set(tips).size).toBe(15);
  });
});

describe('AC-F07-2 — spec-printed §2.1/§2.2 labels are verbatim', () => {
  it('feltStrength labels are Very weak / Weak / OK / Strong / Very strong', () => {
    expect(mapOf('feltStrength')).toEqual({ ...SPEC_FELT_STRENGTH_LABELS });
  });

  it('rpeDescriptors labels are very easy … maximal', () => {
    expect(mapOf('rpeDescriptors')).toEqual({ ...SPEC_RPE_LABELS });
  });

  it('legSoreness labels are None / Mild / Moderate / Heavy', () => {
    expect(mapOf('legSoreness')).toEqual({ ...SPEC_LEG_SORENESS_LABELS });
  });

  it('tank labels are No / A little / Plenty', () => {
    expect(mapOf('tank')).toEqual({ ...SPEC_TANK_LABELS });
  });

  it('painLabels labels are No pain / Slight niggle / Pain', () => {
    expect(mapOf('painLabels')).toEqual({ ...SPEC_PAIN_LABELS });
  });
});

describe('AC-F07-8 — text hygiene: plain text, no markup, no control chars, ≤ 200 chars', () => {
  function allStrings(): Array<{ where: string; value: string }> {
    const strings: Array<{ where: string; value: string }> = [];
    for (const mapName of TRANSLATION_MAPS) {
      const map = mapOf(mapName);
      for (const [key, value] of Object.entries(map)) {
        if (mapName === 'challenges') {
          const entry = value as { label: string; tip: string | null };
          strings.push({ where: `challenges.${key}.label`, value: entry.label });
          if (entry.tip !== null) {
            strings.push({ where: `challenges.${key}.tip`, value: entry.tip });
          }
        } else {
          strings.push({ where: `${mapName}.${key}`, value: value as string });
        }
      }
    }
    expect(strings.length).toBeGreaterThan(60);
    return strings;
  }

  it('no label or tip contains "<" or ">" (no HTML/markup)', () => {
    for (const { where, value } of allStrings()) {
      expect(value.includes('<'), `${where} contains "<"`).toBe(false);
      expect(value.includes('>'), `${where} contains ">"`).toBe(false);
    }
  });

  it('no label or tip contains a C0 or C1 control character', () => {
    for (const { where, value } of allStrings()) {
      expect(hasControlChar(value), `${where} contains a control character`).toBe(false);
    }
  });

  it('no label or tip is empty or longer than 200 characters', () => {
    for (const { where, value } of allStrings()) {
      expect(value.length, `${where} empty`).toBeGreaterThan(0);
      expect(value.length, `${where} longer than 200`).toBeLessThanOrEqual(200);
    }
  });

  it('a script-tag probe is not a challenge key and is never turned into markup', () => {
    const probe = '<script>alert(1)</script>';
    expect(probe in mapOf('challenges')).toBe(false);
    expect(Object.keys(mapOf('challenges'))).not.toContain(probe);
    expect(JSON.stringify(REVIEW_TRANSLATION_EN).includes(probe)).toBe(false);
  });

  it('maps have no own __proto__ key and inherit no leaked labels', () => {
    for (const mapName of TRANSLATION_MAPS) {
      const map = mapOf(mapName);
      expect(Object.prototype.hasOwnProperty.call(map, '__proto__'), mapName).toBe(false);
      expect(Object.getPrototypeOf(map), mapName).toBe(Object.prototype);
    }
  });
});
