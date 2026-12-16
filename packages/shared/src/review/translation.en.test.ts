import { describe, expect, it } from 'vitest';

import * as barrel from '../index';
import {
  BODY_AREAS,
  CHALLENGE_IDS,
  COMPLETION_REASONS,
  COMPLETION_VALUES,
  FELT_STRENGTH_IDS,
  NEXT_DAY_AREAS,
  PAIN_CHARACTERS,
  PAIN_EFFECTS,
  PAIN_LABELS,
  PAIN_SIDES,
  PAIN_WHEN,
  REVIEW_ENUMS_SCHEMA_VERSION,
  RPE_DESCRIPTORS,
  STRENGTH_CHALLENGE_IDS,
  STRENGTH_DIFFICULTY_VALUES,
  STRENGTH_FORM_VALUES,
  TANK_VALUES,
} from './enums';
import { REVIEW_TRANSLATION_EN } from './translation.en';

/**
 * Every string the translation file ships: the label maps plus the challenge labels and tips.
 * The hygiene rules below apply to all of them (AC-F07-8).
 */
function allTranslationStrings(): { key: string; text: string }[] {
  const entries: { key: string; text: string }[] = [];

  const maps = {
    feltStrength: REVIEW_TRANSLATION_EN.feltStrength,
    rpeDescriptors: REVIEW_TRANSLATION_EN.rpeDescriptors,
    bodyAreas: REVIEW_TRANSLATION_EN.bodyAreas,
    painSides: REVIEW_TRANSLATION_EN.painSides,
    painCharacters: REVIEW_TRANSLATION_EN.painCharacters,
    painWhen: REVIEW_TRANSLATION_EN.painWhen,
    painEffects: REVIEW_TRANSLATION_EN.painEffects,
    painLabels: REVIEW_TRANSLATION_EN.painLabels,
    completionValues: REVIEW_TRANSLATION_EN.completionValues,
    completionReasons: REVIEW_TRANSLATION_EN.completionReasons,
    strengthChallenges: REVIEW_TRANSLATION_EN.strengthChallenges,
    tank: REVIEW_TRANSLATION_EN.tank,
    legSoreness: REVIEW_TRANSLATION_EN.legSoreness,
    strengthForm: REVIEW_TRANSLATION_EN.strengthForm,
    strengthDifficulty: REVIEW_TRANSLATION_EN.strengthDifficulty,
    nextDayAreas: REVIEW_TRANSLATION_EN.nextDayAreas,
  };

  for (const [mapName, map] of Object.entries(maps)) {
    for (const [id, label] of Object.entries(map)) {
      entries.push({ key: `${mapName}.${id}`, text: label });
    }
  }

  for (const [id, challenge] of Object.entries(REVIEW_TRANSLATION_EN.challenges)) {
    entries.push({ key: `challenges.${id}.label`, text: challenge.label });
    if (challenge.tip !== null) {
      entries.push({ key: `challenges.${id}.tip`, text: challenge.tip });
    }
  }

  return entries;
}

describe('REVIEW_TRANSLATION_EN — version and locale (REQ-F07-5, AC-F07-6)', () => {
  it('carries the review enum schema version and the English locale', () => {
    expect(REVIEW_TRANSLATION_EN.schemaVersion).toBe(REVIEW_ENUMS_SCHEMA_VERSION);
    expect(REVIEW_TRANSLATION_EN.schemaVersion).toBe(1);
    expect(REVIEW_TRANSLATION_EN.locale).toBe('en');
  });

  it('exposes exactly the contracted maps', () => {
    expect(Object.keys(REVIEW_TRANSLATION_EN).sort()).toEqual([
      'bodyAreas',
      'challenges',
      'completionReasons',
      'completionValues',
      'feltStrength',
      'legSoreness',
      'locale',
      'nextDayAreas',
      'painCharacters',
      'painEffects',
      'painLabels',
      'painSides',
      'painWhen',
      'rpeDescriptors',
      'schemaVersion',
      'strengthChallenges',
      'strengthDifficulty',
      'strengthForm',
      'tank',
    ]);
  });
});

describe('REVIEW_TRANSLATION_EN — exhaustive coverage (AC-F07-5)', () => {
  const CASES: readonly (readonly [string, readonly string[], Readonly<Record<string, string>>])[] =
    [
      ['feltStrength', FELT_STRENGTH_IDS, REVIEW_TRANSLATION_EN.feltStrength],
      [
        'rpeDescriptors',
        RPE_DESCRIPTORS.map((descriptor) => descriptor.id),
        REVIEW_TRANSLATION_EN.rpeDescriptors,
      ],
      ['bodyAreas', BODY_AREAS, REVIEW_TRANSLATION_EN.bodyAreas],
      ['painSides', PAIN_SIDES, REVIEW_TRANSLATION_EN.painSides],
      ['painCharacters', PAIN_CHARACTERS, REVIEW_TRANSLATION_EN.painCharacters],
      ['painWhen', PAIN_WHEN, REVIEW_TRANSLATION_EN.painWhen],
      ['painEffects', PAIN_EFFECTS, REVIEW_TRANSLATION_EN.painEffects],
      ['painLabels', PAIN_LABELS, REVIEW_TRANSLATION_EN.painLabels],
      ['completionValues', COMPLETION_VALUES, REVIEW_TRANSLATION_EN.completionValues],
      ['completionReasons', COMPLETION_REASONS, REVIEW_TRANSLATION_EN.completionReasons],
      ['strengthChallenges', STRENGTH_CHALLENGE_IDS, REVIEW_TRANSLATION_EN.strengthChallenges],
      ['tank', TANK_VALUES, REVIEW_TRANSLATION_EN.tank],
      ['legSoreness', ['0', '1', '2', '3'], REVIEW_TRANSLATION_EN.legSoreness],
      ['strengthForm', STRENGTH_FORM_VALUES, REVIEW_TRANSLATION_EN.strengthForm],
      ['strengthDifficulty', STRENGTH_DIFFICULTY_VALUES, REVIEW_TRANSLATION_EN.strengthDifficulty],
      ['nextDayAreas', NEXT_DAY_AREAS, REVIEW_TRANSLATION_EN.nextDayAreas],
    ];

  it('has exactly one label per enum id and no key outside the enum', () => {
    for (const [name, ids, map] of CASES) {
      expect(Object.keys(map).sort(), name).toEqual([...ids].sort());
    }
    expect(Object.keys(REVIEW_TRANSLATION_EN.challenges).sort()).toEqual([...CHALLENGE_IDS].sort());
  });

  it('gives every id a non-empty, trimmed label', () => {
    for (const { key, text } of allTranslationStrings()) {
      expect(typeof text, key).toBe('string');
      expect(text.length, key).toBeGreaterThan(0);
      expect(text, key).toBe(text.trim());
    }
  });

  it('gives every challenge a label and a tip except the empty spec tip for other', () => {
    for (const id of CHALLENGE_IDS) {
      const entry = REVIEW_TRANSLATION_EN.challenges[id];
      expect(entry.label.length, `${id}.label`).toBeGreaterThan(0);
      if (id === 'other') {
        expect(entry.tip, `${id}.tip`).toBeNull();
      } else {
        expect(typeof entry.tip, `${id}.tip`).toBe('string');
        expect(entry.tip?.length ?? 0, `${id}.tip`).toBeGreaterThan(0);
      }
    }

    const tips = CHALLENGE_IDS.map((id) => REVIEW_TRANSLATION_EN.challenges[id].tip).filter(
      (tip) => tip !== null,
    );
    expect(tips).toHaveLength(15);
  });
});

describe('REVIEW_TRANSLATION_EN — verbatim spec labels (REQ-F07-5, AC-F07-2)', () => {
  it('copies every §2.3 challenge label and tip verbatim', () => {
    const expected = {
      legs_heavy: {
        label: 'Legs felt heavy',
        tip: 'Check strength timing and sleep; keep easy runs truly easy',
      },
      breathing: {
        label: 'Breathing or heart rate too high',
        tip: 'Slow down; easy pace should allow full sentences',
      },
      pace_too_hard: {
        label: "Couldn't hold the target pace",
        tip: 'Targets may be too fast; consider a lower target or a time trial',
      },
      pace_too_easy: {
        label: 'Pace felt too easy',
        tip: 'Do not speed up on your own; a new race or time trial result updates the paces',
      },
      heat_humidity: {
        label: 'Heat or humidity',
        tip: 'Run earlier, hydrate, and slow down on hot days',
      },
      side_stitch: {
        label: 'Side stitch',
        tip: 'Check breathing rhythm and recent food and drink timing',
      },
      stomach: {
        label: 'Stomach or GI problems',
        tip: 'Practice fueling in training; avoid new foods before key runs',
      },
      fueling_energy: {
        label: 'Low energy or hit the wall',
        tip: 'Eat before long runs and fuel during runs of 18 km or more',
      },
      hydration: {
        label: 'Thirsty or dehydrated',
        tip: 'Start hydrated; carry water on long runs',
      },
      mental: {
        label: 'Mentally hard or unmotivated',
        tip: 'Break the run into parts; plan routes and company',
      },
      sleep_stress: {
        label: 'Poor sleep or high stress',
        tip: 'Treat the next quality session as optional if this repeats',
      },
      terrain_hills: {
        label: 'Hills or rough terrain',
        tip: 'Judge effort, not pace, on hills',
      },
      traffic_crowd: {
        label: 'Traffic or crowds',
        tip: 'Prefer car-free roads for quality runs where possible',
      },
      gear_blister: {
        label: 'Shoes, gear, or blisters',
        tip: 'Check shoe fit and age; test gear before long runs',
      },
      time_pressure: {
        label: 'Rushed or short on time',
        tip: 'Move the session or shorten it deliberately',
      },
      other: { label: 'Other (use the note)', tip: null },
    } as const;

    expect(Object.keys(expected).sort()).toEqual([...CHALLENGE_IDS].sort());
    for (const id of CHALLENGE_IDS) {
      expect(REVIEW_TRANSLATION_EN.challenges[id], id).toEqual(expected[id]);
    }
  });

  it('uses the §2.1 felt-strength labels', () => {
    expect(REVIEW_TRANSLATION_EN.feltStrength).toEqual({
      very_weak: 'Very weak',
      weak: 'Weak',
      ok: 'OK',
      strong: 'Strong',
      very_strong: 'Very strong',
    });
  });

  it('uses the §2.1 RPE descriptors', () => {
    expect(REVIEW_TRANSLATION_EN.rpeDescriptors).toEqual({
      very_easy: 'very easy',
      easy: 'easy',
      moderate: 'moderate',
      hard: 'hard',
      very_hard: 'very hard',
      maximal: 'maximal',
    });
  });

  it('uses the §2.1 leg-soreness and tank labels', () => {
    expect(REVIEW_TRANSLATION_EN.legSoreness).toEqual({
      '0': 'None',
      '1': 'Mild',
      '2': 'Moderate',
      '3': 'Heavy',
    });
    expect(REVIEW_TRANSLATION_EN.tank).toEqual({
      empty: 'No',
      little: 'A little',
      plenty: 'Plenty',
    });
  });

  it('uses the §2.2 pain labels the UI sketch prints', () => {
    expect(REVIEW_TRANSLATION_EN.painLabels).toEqual({
      none: 'No pain',
      niggle: 'Slight niggle',
      pain: 'Pain',
    });
  });

  it('gives every map a distinct label set with no empty entry', () => {
    for (const [name, ids, map] of [
      ['bodyAreas', BODY_AREAS, REVIEW_TRANSLATION_EN.bodyAreas],
      ['painSides', PAIN_SIDES, REVIEW_TRANSLATION_EN.painSides],
      ['painCharacters', PAIN_CHARACTERS, REVIEW_TRANSLATION_EN.painCharacters],
      ['painWhen', PAIN_WHEN, REVIEW_TRANSLATION_EN.painWhen],
      ['painEffects', PAIN_EFFECTS, REVIEW_TRANSLATION_EN.painEffects],
      ['completionValues', COMPLETION_VALUES, REVIEW_TRANSLATION_EN.completionValues],
      ['completionReasons', COMPLETION_REASONS, REVIEW_TRANSLATION_EN.completionReasons],
      ['strengthChallenges', STRENGTH_CHALLENGE_IDS, REVIEW_TRANSLATION_EN.strengthChallenges],
      ['strengthForm', STRENGTH_FORM_VALUES, REVIEW_TRANSLATION_EN.strengthForm],
      ['strengthDifficulty', STRENGTH_DIFFICULTY_VALUES, REVIEW_TRANSLATION_EN.strengthDifficulty],
      ['nextDayAreas', NEXT_DAY_AREAS, REVIEW_TRANSLATION_EN.nextDayAreas],
    ] as const) {
      expect(Object.keys(map).sort(), name).toEqual([...ids].sort());
      expect(new Set(Object.values(map)).size, name).toBe(ids.length);
    }
  });

  it('keeps the strength challenge labels distinct from the run challenge labels', () => {
    const runLabels = new Set(
      CHALLENGE_IDS.map((id) => REVIEW_TRANSLATION_EN.challenges[id].label),
    );
    const shared = STRENGTH_CHALLENGE_IDS.map(
      (id) => REVIEW_TRANSLATION_EN.strengthChallenges[id],
    ).filter((label) => runLabels.has(label));
    expect(shared).toEqual([]);
    expect(REVIEW_TRANSLATION_EN.challenges.other.label).toBe('Other (use the note)');
    expect(REVIEW_TRANSLATION_EN.strengthChallenges.other).toBe('Other');
  });
});

describe('REVIEW_TRANSLATION_EN — plain-text hygiene (AC-F07-8)', () => {
  /** True when the text carries a C0 or C1 control character (checked by code point). */
  function hasControlCharacter(text: string): boolean {
    for (let index = 0; index < text.length; index += 1) {
      const code = text.charCodeAt(index);
      if (code <= 0x1f || (code >= 0x7f && code <= 0x9f)) {
        return true;
      }
    }
    return false;
  }

  it('contains no markup, no control character and no label above 200 characters', () => {
    for (const { key, text } of allTranslationStrings()) {
      expect(/[<>]/.test(text), `${key} contains markup: ${text}`).toBe(false);
      expect(hasControlCharacter(text), `${key} contains a control character`).toBe(false);
      expect(text.length, `${key} is ${text.length} characters`).toBeLessThanOrEqual(200);
    }
  });

  it('renders a script-tag probe as plain text when used as a label lookup', () => {
    // The package exposes strings only: a lookup returns the stored string, untouched and
    // unescaped, and nothing in this module builds markup from it.
    const probe = '<script>alert(1)</script>';
    const lookup = (
      REVIEW_TRANSLATION_EN.completionReasons as Readonly<Record<string, string | undefined>>
    )[probe];
    expect(lookup).toBeUndefined();
    expect(REVIEW_TRANSLATION_EN.completionReasons.other).toBe('Other');
  });
});

describe('@coach/shared barrel — F07 translation export (REQ-F07-8)', () => {
  it('re-exports REVIEW_TRANSLATION_EN as the module binding', () => {
    expect(barrel.REVIEW_TRANSLATION_EN).toBe(REVIEW_TRANSLATION_EN);
  });

  it('looks up the §2.3 challenge label and tip through the barrel', () => {
    expect(barrel.REVIEW_TRANSLATION_EN.challenges.legs_heavy).toEqual({
      label: 'Legs felt heavy',
      tip: 'Check strength timing and sleep; keep easy runs truly easy',
    });
  });
});
