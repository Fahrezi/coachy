import {
  REVIEW_ENUMS_SCHEMA_VERSION,
  type BodyArea,
  type ChallengeId,
  type CompletionReason,
  type CompletionValue,
  type FeltStrengthId,
  type NextDayArea,
  type PainCharacter,
  type PainEffect,
  type PainLabel,
  type PainSide,
  type PainWhen,
  type RpeDescriptorId,
  type StrengthChallengeId,
  type StrengthDifficulty,
  type StrengthForm,
  type TankValue,
} from './enums';

/**
 * The English labels for the review option lists (Review spec §2.1-2.3, §3.2-3.4, §4; DR-19).
 *
 * This is the only place English review text lives (REQ-F07-6): `enums.ts` holds ids and ranges,
 * this file holds the words. Every map is typed `Record<EnumId, string>`, so a missing or extra
 * id is a compile error; a later locale file adds beside this one with the same shape and no
 * change to the constants (Review §4, "English first, Indonesian-ready").
 *
 * Labels are plain text and are rendered as text, never as HTML. The §2.3 challenge labels and
 * tips are copied verbatim, including the empty tip for `other`.
 */
interface ReviewTranslationEn {
  schemaVersion: typeof REVIEW_ENUMS_SCHEMA_VERSION;
  locale: 'en';
  feltStrength: Record<FeltStrengthId, string>;
  rpeDescriptors: Record<RpeDescriptorId, string>;
  bodyAreas: Record<BodyArea, string>;
  painSides: Record<PainSide, string>;
  painCharacters: Record<PainCharacter, string>;
  painWhen: Record<PainWhen, string>;
  painEffects: Record<PainEffect, string>;
  painLabels: Record<PainLabel, string>;
  completionValues: Record<CompletionValue, string>;
  completionReasons: Record<CompletionReason, string>;
  challenges: Record<ChallengeId, { label: string; tip: string | null }>;
  strengthChallenges: Record<StrengthChallengeId, string>;
  tank: Record<TankValue, string>;
  legSoreness: Record<'0' | '1' | '2' | '3', string>;
  strengthForm: Record<StrengthForm, string>;
  strengthDifficulty: Record<StrengthDifficulty, string>;
  nextDayAreas: Record<NextDayArea, string>;
}

/** English review labels, keyed by enum id and pinned to the review enum version. */
export const REVIEW_TRANSLATION_EN: ReviewTranslationEn = {
  schemaVersion: REVIEW_ENUMS_SCHEMA_VERSION,
  locale: 'en',
  feltStrength: {
    very_weak: 'Very weak',
    weak: 'Weak',
    ok: 'OK',
    strong: 'Strong',
    very_strong: 'Very strong',
  },
  rpeDescriptors: {
    very_easy: 'very easy',
    easy: 'easy',
    moderate: 'moderate',
    hard: 'hard',
    very_hard: 'very hard',
    maximal: 'maximal',
  },
  bodyAreas: {
    foot_arch: 'Foot arch',
    heel: 'Heel',
    ankle: 'Ankle',
    achilles: 'Achilles',
    calf: 'Calf',
    shin: 'Shin',
    knee: 'Knee',
    quad: 'Quad',
    hamstring: 'Hamstring',
    hip_glute: 'Hip or glute',
    groin: 'Groin',
    lower_back: 'Lower back',
    other: 'Other',
  },
  painSides: {
    left: 'Left',
    right: 'Right',
    both: 'Both',
  },
  painCharacters: {
    ache: 'Ache',
    sharp: 'Sharp',
    burning: 'Burning',
    tightness: 'Tightness',
    stiffness: 'Stiffness',
    other: 'Other',
  },
  painWhen: {
    before: 'Before',
    during: 'During',
    after: 'After',
    next_morning: 'Next morning',
  },
  painEffects: {
    none: 'None',
    changed_form: 'Changed form',
    slowed: 'Slowed',
    stopped: 'Stopped',
  },
  painLabels: {
    none: 'No pain',
    niggle: 'Slight niggle',
    pain: 'Pain',
  },
  completionValues: {
    as_planned: 'As planned',
    shortened: 'Shortened',
    extended: 'Extended',
    stopped_early: 'Stopped early',
    skipped: 'Skipped',
  },
  completionReasons: {
    tired: 'Tired',
    sick: 'Sick',
    pain: 'Pain',
    time: 'Time',
    heat: 'Heat',
    rain: 'Rain',
    travel: 'Travel',
    motivation: 'Motivation',
    schedule_conflict: 'Schedule conflict',
    other: 'Other',
  },
  challenges: {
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
    other: {
      label: 'Other (use the note)',
      tip: null,
    },
  },
  strengthChallenges: {
    low_energy: 'Low energy',
    tired_from_run: 'Tired from running',
    form_breaking: 'Form breaking down',
    balance: 'Balance',
    grip: 'Grip',
    weight_too_heavy: 'Weight too heavy',
    weight_too_light: 'Weight too light',
    equipment_unavailable: 'Equipment unavailable',
    time_short: 'Short on time',
    joint_discomfort: 'Joint discomfort',
    motivation: 'Motivation',
    other: 'Other',
  },
  tank: {
    empty: 'No',
    little: 'A little',
    plenty: 'Plenty',
  },
  legSoreness: {
    '0': 'None',
    '1': 'Mild',
    '2': 'Moderate',
    '3': 'Heavy',
  },
  strengthForm: {
    clean: 'Clean',
    ok: 'OK',
    breaking_down: 'Breaking down',
  },
  strengthDifficulty: {
    easier: 'Easier',
    as_expected: 'As expected',
    harder: 'Harder',
  },
  nextDayAreas: {
    quads: 'Quads',
    hamstrings: 'Hamstrings',
    glutes: 'Glutes',
    calves: 'Calves',
    other: 'Other',
  },
};
