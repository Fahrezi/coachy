/**
 * F07 — Independent oracles and helpers for the review enums (versioned
 * constants) and English translation acceptance suites.
 *
 * Every expected id, order, range, label and tip below is copied from
 * `docs/reports/phase-02/features/F07-review-enums-and-translation.md`
 * (REQ-F07-1..8, AC-F07-1..9) and `COACH_APP_REVIEW_SPEC.md` §2.1-§2.3,
 * §3.2-§3.4, before reading `packages/shared/src/review/*`. No value is
 * imported from the implementation under test.
 *
 * Deterministic: fixed literals, a seeded PRNG (`mulberry32`), no network, no
 * clock, synthetic data only.
 */

export const EXPECTED_ENUMS_VERSION = 1;

/** REQ-F07-1 / §2.1 felt strength values and ids (index-aligned). */
export const FELT_STRENGTH_VALUES = [1, 2, 3, 4, 5] as const;
export const FELT_STRENGTH_IDS = ['very_weak', 'weak', 'ok', 'strong', 'very_strong'] as const;

/** REQ-F07-1 / §2.1 RPE descriptor ranges. */
export const RPE_DESCRIPTORS = [
  { id: 'very_easy', min: 1, max: 2 },
  { id: 'easy', min: 3, max: 4 },
  { id: 'moderate', min: 5, max: 6 },
  { id: 'hard', min: 7, max: 8 },
  { id: 'very_hard', min: 9, max: 9 },
  { id: 'maximal', min: 10, max: 10 },
] as const;

export const RPE_DESCRIPTOR_IDS = [
  'very_easy',
  'easy',
  'moderate',
  'hard',
  'very_hard',
  'maximal',
] as const;

/** REQ-F07-1 / §2.2 body areas, in spec order (13 ids). */
export const BODY_AREAS = [
  'foot_arch',
  'heel',
  'ankle',
  'achilles',
  'calf',
  'shin',
  'knee',
  'quad',
  'hamstring',
  'hip_glute',
  'groin',
  'lower_back',
  'other',
] as const;

/** §2.2 pain block ids. */
export const PAIN_SIDES = ['left', 'right', 'both'] as const;
export const PAIN_CHARACTERS = [
  'ache',
  'sharp',
  'burning',
  'tightness',
  'stiffness',
  'other',
] as const;
export const PAIN_WHEN = ['before', 'during', 'after', 'next_morning'] as const;
export const PAIN_EFFECTS = ['none', 'changed_form', 'slowed', 'stopped'] as const;
export const PAIN_LABELS = ['none', 'niggle', 'pain'] as const;

/** REQ-F07-1 / §2.1 completion values (5) and reasons (10), in spec order. */
export const COMPLETION_VALUES = [
  'as_planned',
  'shortened',
  'extended',
  'stopped_early',
  'skipped',
] as const;
export const COMPLETION_REASONS = [
  'tired',
  'sick',
  'pain',
  'time',
  'heat',
  'rain',
  'travel',
  'motivation',
  'schedule_conflict',
  'other',
] as const;

/** REQ-F07-1 / AC-F07-2 — the §2.3 challenge table verbatim (16 rows, 15 tips). */
export const CHALLENGE_TABLE = [
  {
    id: 'legs_heavy',
    label: 'Legs felt heavy',
    tip: 'Check strength timing and sleep; keep easy runs truly easy',
  },
  {
    id: 'breathing',
    label: 'Breathing or heart rate too high',
    tip: 'Slow down; easy pace should allow full sentences',
  },
  {
    id: 'pace_too_hard',
    label: "Couldn't hold the target pace",
    tip: 'Targets may be too fast; consider a lower target or a time trial',
  },
  {
    id: 'pace_too_easy',
    label: 'Pace felt too easy',
    tip: 'Do not speed up on your own; a new race or time trial result updates the paces',
  },
  {
    id: 'heat_humidity',
    label: 'Heat or humidity',
    tip: 'Run earlier, hydrate, and slow down on hot days',
  },
  {
    id: 'side_stitch',
    label: 'Side stitch',
    tip: 'Check breathing rhythm and recent food and drink timing',
  },
  {
    id: 'stomach',
    label: 'Stomach or GI problems',
    tip: 'Practice fueling in training; avoid new foods before key runs',
  },
  {
    id: 'fueling_energy',
    label: 'Low energy or hit the wall',
    tip: 'Eat before long runs and fuel during runs of 18 km or more',
  },
  {
    id: 'hydration',
    label: 'Thirsty or dehydrated',
    tip: 'Start hydrated; carry water on long runs',
  },
  {
    id: 'mental',
    label: 'Mentally hard or unmotivated',
    tip: 'Break the run into parts; plan routes and company',
  },
  {
    id: 'sleep_stress',
    label: 'Poor sleep or high stress',
    tip: 'Treat the next quality session as optional if this repeats',
  },
  {
    id: 'terrain_hills',
    label: 'Hills or rough terrain',
    tip: 'Judge effort, not pace, on hills',
  },
  {
    id: 'traffic_crowd',
    label: 'Traffic or crowds',
    tip: 'Prefer car-free roads for quality runs where possible',
  },
  {
    id: 'gear_blister',
    label: 'Shoes, gear, or blisters',
    tip: 'Check shoe fit and age; test gear before long runs',
  },
  {
    id: 'time_pressure',
    label: 'Rushed or short on time',
    tip: 'Move the session or shorten it deliberately',
  },
  { id: 'other', label: 'Other (use the note)', tip: null },
] as const;

export const CHALLENGE_IDS = [
  'legs_heavy',
  'breathing',
  'pace_too_hard',
  'pace_too_easy',
  'heat_humidity',
  'side_stitch',
  'stomach',
  'fueling_energy',
  'hydration',
  'mental',
  'sleep_stress',
  'terrain_hills',
  'traffic_crowd',
  'gear_blister',
  'time_pressure',
  'other',
] as const;

/** REQ-F07-1 / §3.3 strength challenge ids, in spec order (12 ids). */
export const STRENGTH_CHALLENGE_IDS = [
  'low_energy',
  'tired_from_run',
  'form_breaking',
  'balance',
  'grip',
  'weight_too_heavy',
  'weight_too_light',
  'equipment_unavailable',
  'time_short',
  'joint_discomfort',
  'motivation',
  'other',
] as const;

/** REQ-F07-1 remaining lists. */
export const TANK_VALUES = ['empty', 'little', 'plenty'] as const;
export const LEG_SORENESS_VALUES = [0, 1, 2, 3] as const;
export const STRENGTH_FORM_VALUES = ['clean', 'ok', 'breaking_down'] as const;
export const STRENGTH_DIFFICULTY_VALUES = ['easier', 'as_expected', 'harder'] as const;
export const NEXT_DAY_AREAS = ['quads', 'hamstrings', 'glutes', 'calves', 'other'] as const;
export const REPS_IN_RESERVE_VALUES = [0, 1, 2, 3, 4] as const;
export const EXTRA_SETS_POSSIBLE_VALUES = [0, 1, 2, 3] as const;

/** REQ-F07-1 — the 21 exported runtime constants (version + 20 lists). */
export const ENUMS_CONSTANTS = [
  'REVIEW_ENUMS_SCHEMA_VERSION',
  'FELT_STRENGTH_VALUES',
  'FELT_STRENGTH_IDS',
  'RPE_DESCRIPTORS',
  'BODY_AREAS',
  'PAIN_SIDES',
  'PAIN_CHARACTERS',
  'PAIN_WHEN',
  'PAIN_EFFECTS',
  'PAIN_LABELS',
  'COMPLETION_VALUES',
  'COMPLETION_REASONS',
  'CHALLENGE_IDS',
  'STRENGTH_CHALLENGE_IDS',
  'TANK_VALUES',
  'LEG_SORENESS_VALUES',
  'STRENGTH_FORM_VALUES',
  'STRENGTH_DIFFICULTY_VALUES',
  'NEXT_DAY_AREAS',
  'REPS_IN_RESERVE_VALUES',
  'EXTRA_SETS_POSSIBLE_VALUES',
] as const;

/** REQ-F07-2 — the 21 exported zod schemas. */
export const ENUMS_SCHEMAS = [
  'oneToFiveSchema',
  'bodyAreaSchema',
  'painSideSchema',
  'painCharacterSchema',
  'painWhenSchema',
  'painEffectSchema',
  'painLabelSchema',
  'completionValueSchema',
  'completionReasonSchema',
  'challengeIdSchema',
  'strengthChallengeIdSchema',
  'tankSchema',
  'legSorenessSchema',
  'strengthFormSchema',
  'strengthDifficultySchema',
  'nextDayAreaSchema',
  'feltStrengthSchema',
  'rpeSchema',
  'repsInReserveSchema',
  'extraSetsPossibleSchema',
  'sleepQualitySchema',
] as const;

/** Every runtime value `review/enums.ts` declares (44 = 21 + 21 + describeRpe + bundle). */
export const ENUMS_RUNTIME_EXPORTS = [
  ...ENUMS_CONSTANTS,
  ...ENUMS_SCHEMAS,
  'describeRpe',
  'REVIEW_ENUMS',
] as const;

/** REQ-F07-8 — the 45 REQ-F07 runtime symbols the barrel must export (48 → 93). */
export const F07_BARREL_RUNTIME = [...ENUMS_RUNTIME_EXPORTS, 'REVIEW_TRANSLATION_EN'] as const;

/** REQ-F07-1/2 — enum schemas and the exact ids each accepts. */
export const ENUM_SCHEMA_VECTORS = [
  { name: 'bodyAreaSchema', ids: BODY_AREAS },
  { name: 'painSideSchema', ids: PAIN_SIDES },
  { name: 'painCharacterSchema', ids: PAIN_CHARACTERS },
  { name: 'painWhenSchema', ids: PAIN_WHEN },
  { name: 'painEffectSchema', ids: PAIN_EFFECTS },
  { name: 'painLabelSchema', ids: PAIN_LABELS },
  { name: 'completionValueSchema', ids: COMPLETION_VALUES },
  { name: 'completionReasonSchema', ids: COMPLETION_REASONS },
  { name: 'challengeIdSchema', ids: CHALLENGE_IDS },
  { name: 'strengthChallengeIdSchema', ids: STRENGTH_CHALLENGE_IDS },
  { name: 'tankSchema', ids: TANK_VALUES },
  { name: 'strengthFormSchema', ids: STRENGTH_FORM_VALUES },
  { name: 'strengthDifficultySchema', ids: STRENGTH_DIFFICULTY_VALUES },
  { name: 'nextDayAreaSchema', ids: NEXT_DAY_AREAS },
] as const;

/** REQ-F07-2 — numeric integer schemas and their inclusive bounds. */
export const NUMERIC_SCHEMA_VECTORS = [
  { name: 'oneToFiveSchema', min: 1, max: 5 },
  { name: 'feltStrengthSchema', min: 1, max: 5 },
  { name: 'sleepQualitySchema', min: 1, max: 5 },
  { name: 'rpeSchema', min: 1, max: 10 },
  { name: 'legSorenessSchema', min: 0, max: 3 },
  { name: 'repsInReserveSchema', min: 0, max: 4 },
  { name: 'extraSetsPossibleSchema', min: 0, max: 3 },
] as const;

/** AC-F07-6 / REQ-F07-4 — the exact 20 keys of the versioned bundle. */
export const REVIEW_ENUMS_KEYS = [
  'schemaVersion',
  'feltStrength',
  'rpeDescriptors',
  'bodyAreas',
  'painSides',
  'painCharacters',
  'painWhen',
  'painEffects',
  'painLabels',
  'completionValues',
  'completionReasons',
  'challengeIds',
  'strengthChallengeIds',
  'tankValues',
  'legSorenessValues',
  'strengthFormValues',
  'strengthDifficultyValues',
  'nextDayAreas',
  'repsInReserveValues',
  'extraSetsPossibleValues',
] as const;

/**
 * REQ-F07-4 bundle list keys -> the exported top-level list they must mirror.
 * `feltStrength` is the one ambiguous key: the card names the key but not
 * whether it carries the numeric values or the ids (REQ-F07-5 keys the
 * translation map by ids), so both exported felt-strength lists are accepted
 * and the choice is recorded as a QA note (not a defect).
 */
export const REVIEW_ENUMS_LIST_MAP = {
  rpeDescriptors: 'RPE_DESCRIPTORS',
  bodyAreas: 'BODY_AREAS',
  painSides: 'PAIN_SIDES',
  painCharacters: 'PAIN_CHARACTERS',
  painWhen: 'PAIN_WHEN',
  painEffects: 'PAIN_EFFECTS',
  painLabels: 'PAIN_LABELS',
  completionValues: 'COMPLETION_VALUES',
  completionReasons: 'COMPLETION_REASONS',
  challengeIds: 'CHALLENGE_IDS',
  strengthChallengeIds: 'STRENGTH_CHALLENGE_IDS',
  tankValues: 'TANK_VALUES',
  legSorenessValues: 'LEG_SORENESS_VALUES',
  strengthFormValues: 'STRENGTH_FORM_VALUES',
  strengthDifficultyValues: 'STRENGTH_DIFFICULTY_VALUES',
  nextDayAreas: 'NEXT_DAY_AREAS',
  repsInReserveValues: 'REPS_IN_RESERVE_VALUES',
  extraSetsPossibleValues: 'EXTRA_SETS_POSSIBLE_VALUES',
} as const;

/** REQ-F07-5 / Interface Contract — the 17 translation label maps. */
export const TRANSLATION_MAPS = [
  'feltStrength',
  'rpeDescriptors',
  'bodyAreas',
  'painSides',
  'painCharacters',
  'painWhen',
  'painEffects',
  'painLabels',
  'completionValues',
  'completionReasons',
  'challenges',
  'strengthChallenges',
  'tank',
  'legSoreness',
  'strengthForm',
  'strengthDifficulty',
  'nextDayAreas',
] as const;

/** REQ-F07-5 — `schemaVersion`, `locale` and the 17 maps. */
export const TRANSLATION_TOP_KEYS = ['schemaVersion', 'locale', ...TRANSLATION_MAPS] as const;

/**
 * Translation map -> the enum ids its `Object.keys` must equal (sorted).
 * `legSoreness` is keyed by the string forms of 0-3 (`Record<'0'|'1'|'2'|'3'>`).
 */
export const TRANSLATION_ENUM_IDS = {
  feltStrength: FELT_STRENGTH_IDS,
  rpeDescriptors: RPE_DESCRIPTOR_IDS,
  bodyAreas: BODY_AREAS,
  painSides: PAIN_SIDES,
  painCharacters: PAIN_CHARACTERS,
  painWhen: PAIN_WHEN,
  painEffects: PAIN_EFFECTS,
  painLabels: PAIN_LABELS,
  completionValues: COMPLETION_VALUES,
  completionReasons: COMPLETION_REASONS,
  challenges: CHALLENGE_IDS,
  strengthChallenges: STRENGTH_CHALLENGE_IDS,
  tank: TANK_VALUES,
  legSoreness: ['0', '1', '2', '3'],
  strengthForm: STRENGTH_FORM_VALUES,
  strengthDifficulty: STRENGTH_DIFFICULTY_VALUES,
  nextDayAreas: NEXT_DAY_AREAS,
} as const;

/** §2.1/§2.2/REQ-F07-5 — labels the spec prints verbatim. */
export const SPEC_FELT_STRENGTH_LABELS = {
  very_weak: 'Very weak',
  weak: 'Weak',
  ok: 'OK',
  strong: 'Strong',
  very_strong: 'Very strong',
} as const;

export const SPEC_RPE_LABELS = {
  very_easy: 'very easy',
  easy: 'easy',
  moderate: 'moderate',
  hard: 'hard',
  very_hard: 'very hard',
  maximal: 'maximal',
} as const;

export const SPEC_LEG_SORENESS_LABELS = {
  '0': 'None',
  '1': 'Mild',
  '2': 'Moderate',
  '3': 'Heavy',
} as const;

export const SPEC_TANK_LABELS = {
  empty: 'No',
  little: 'A little',
  plenty: 'Plenty',
} as const;

export const SPEC_PAIN_LABELS = {
  none: 'No pain',
  niggle: 'Slight niggle',
  pain: 'Pain',
} as const;

/** Every string that only lives in the translation file (AC-F07-7 source scan). */
export const SPEC_LABEL_TEXTS = [
  'Very weak',
  'Weak',
  'OK',
  'Strong',
  'Very strong',
  'very easy',
  'moderate',
  'very hard',
  'maximal',
  'None',
  'Mild',
  'Moderate',
  'Heavy',
  'No',
  'A little',
  'Plenty',
  'No pain',
  'Slight niggle',
  'Pain',
  ...CHALLENGE_TABLE.map((entry) => entry.label),
  ...CHALLENGE_TABLE.flatMap((entry) => (entry.tip === null ? [] : [entry.tip])),
] as const;

/** Minimal structural schema surface used by the rejection helpers. */
export interface Parseable {
  safeParse(value: unknown): { success: boolean };
}

/** One issue as reported by zod. */
export interface IssueLike {
  path: Array<string | number>;
  message: string;
  code?: string;
}

/** Extract the issues of a failing parse, failing loudly if it unexpectedly passed. */
export function issuesOf(schema: Parseable, value: unknown, label: string): IssueLike[] {
  const result = schema.safeParse(value) as {
    success: boolean;
    error?: { issues: IssueLike[] };
  };
  if (result.success) {
    throw new Error(`expected ${label} to be rejected, but it parsed`);
  }
  return result.error?.issues ?? [];
}

/** Assert a value parses, failing with the reported issue paths when it does not. */
export function expectAccepts(schema: Parseable, value: unknown, label: string): void {
  const result = schema.safeParse(value) as {
    success: boolean;
    error?: { issues: IssueLike[] };
  };
  if (!result.success) {
    throw new Error(
      `expected ${label} to parse, got issues: ${JSON.stringify(
        result.error?.issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`),
      )}`,
    );
  }
}

/** Assert a value is rejected and every issue carries a path array and a non-empty message. */
export function expectRejects(schema: Parseable, value: unknown, label: string): void {
  const issues = issuesOf(schema, value, label);
  if (issues.length === 0) {
    throw new Error(`expected ${label} to report at least one issue`);
  }
  for (const issue of issues) {
    if (!Array.isArray(issue.path)) {
      throw new Error(`expected ${label} to report an issue path array`);
    }
    if (typeof issue.message !== 'string' || issue.message.trim().length === 0) {
      throw new Error(`expected ${label} to carry a non-empty issue message`);
    }
  }
}

/** Deterministic PRNG (mulberry32) so every generated vector is reproducible. */
export function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Inclusive integer in [min, max] from a PRNG. */
export function randomInt(next: () => number, min: number, max: number): number {
  return min + Math.floor(next() * (max - min + 1));
}

/** Deterministic pick from a non-empty pool. */
export function pick<T>(next: () => number, pool: readonly T[]): T {
  return pool[randomInt(next, 0, pool.length - 1)];
}

/** Oracle for `describeRpe` built from the §2.1 descriptor table. */
export function expectedDescribeRpe(value: unknown): string | null {
  if (typeof value !== 'number' || !Number.isInteger(value)) {
    return null;
  }
  const descriptor = RPE_DESCRIPTORS.find((entry) => value >= entry.min && value <= entry.max);
  return descriptor ? descriptor.id : null;
}

/** All C0/C1 control code points (0x00-0x1F and 0x7F-0x9F). */
export const CONTROL_CODE_POINTS: number[] = [
  ...Array.from({ length: 32 }, (_, index) => index),
  ...Array.from({ length: 33 }, (_, index) => 0x7f + index),
];

/** True when `text` contains a C0 or C1 control character. */
export function hasControlChar(text: string): boolean {
  return [...text].some((character) =>
    CONTROL_CODE_POINTS.includes(character.codePointAt(0) ?? -1),
  );
}
