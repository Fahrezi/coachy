/**
 * F09 — Independent fixtures and oracles for the six Review §5 record schemas
 * (`PainEntry`, `RunReview`, `StrengthExerciseReview`, `StrengthReview`,
 * `NextDayFollowUp`, `WeeklyReview`).
 *
 * Everything below is transcribed from
 * `docs/reports/phase-02/features/F09-review-schemas.md` (REQ-F09-1..9,
 * AC-F09-1..14), `COACH_APP_REVIEW_SPEC.md` §5 and §2.2, and
 * `docs/reports/decisions.md` DR-17/DR-18/DR-19, **before reading
 * `packages/shared/src/review/schemas.ts`**. No value, helper or constant is
 * imported from the implementation under test — the enum vocabularies are
 * re-stated here from the spec so a wrong enum in the implementation cannot
 * move both sides of a comparison together.
 *
 * Deterministic: fixed literals, a seeded PRNG (`mulberry32`), no network, no
 * clock, synthetic data only.
 */

/** A canonical 26-character Crockford-base32 ULID (first char 0-7), per F01. */
export const VALID_ULID = '01ARZ3NDEKTSV4RRFFQ69G5FAV';

/** A second canonical ULID for the `activityId` / `strengthReviewId` links. */
export const SECOND_ULID = '01ARZ3NDEKTSV4RRFFQ69G5FAW';

/** Fixed review instant used by every fixture (UTC, `Z` suffix, DR-17). */
export const REVIEWED_AT = '2026-12-06T07:00:00.000Z';

/** The five record-envelope field names, in contract order (DR-17). */
export const ENVELOPE_KEYS = [
  'id',
  'schemaVersion',
  'createdAt',
  'updatedAt',
  'deletedAt',
] as const;

/** Fixed record envelope shared by every F09 record schema (DR-17). */
export const ENVELOPE: Record<string, unknown> = {
  id: VALID_ULID,
  schemaVersion: 1,
  createdAt: '2026-12-06T07:00:00.000Z',
  updatedAt: '2026-12-06T07:00:00.000Z',
  deletedAt: null,
};

/** Fresh envelope copy (never share mutable state between tests). */
export function envelope(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { ...ENVELOPE, ...overrides };
}

/** §2.2 body areas, in spec order (13 ids). */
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

/** §2.2 pain block vocabularies. */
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

/** REQ-F09-2 / §2.1 run-report vocabularies. */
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

/** §2.3 run challenge ids (16). */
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

/** §3.3 strength challenge ids (12). */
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

/** Remaining §5 vocabularies and numeric scales. */
export const TANK_VALUES = ['empty', 'little', 'plenty'] as const;
export const STRENGTH_FORM_VALUES = ['clean', 'ok', 'breaking_down'] as const;
export const STRENGTH_DIFFICULTY_VALUES = ['easier', 'as_expected', 'harder'] as const;
export const NEXT_DAY_AREAS = ['quads', 'hamstrings', 'glutes', 'calves', 'other'] as const;
export const TEMPLATES = ['A', 'B', 'C'] as const;

/** §2.2 — `severity >= 4` escalates the derived level. */
export const PAIN_SEVERITY_MIN = 4;

/** §2.2 — characters that escalate on their own. */
export const ESCALATING_CHARACTERS = ['sharp', 'burning'] as const;

/** §2.2 — effects that escalate on their own. */
export const ESCALATING_EFFECTS = ['slowed', 'stopped'] as const;

export type PainLevelName = 'none' | 'niggle' | 'pain';

/** One pain entry as the contract stores it. */
export interface PainEntrySample {
  area?: string;
  side?: string;
  severity: number;
  character?: string;
  when?: string;
  effect: string;
}

/**
 * §2.2 oracle, written out independently of `derivePainLevel`: `pain` if any
 * entry has severity >= 4, character `sharp`/`burning`, or effect
 * `slowed`/`stopped`; else `niggle` when there is at least one entry; else
 * `none`.
 */
export function expectedPainLevel(entries: readonly PainEntrySample[]): PainLevelName {
  if (entries.length === 0) {
    return 'none';
  }
  const escalates = entries.some(
    (entry) =>
      entry.severity >= PAIN_SEVERITY_MIN ||
      (ESCALATING_CHARACTERS as readonly string[]).includes(entry.character ?? '') ||
      (ESCALATING_EFFECTS as readonly string[]).includes(entry.effect),
  );
  return escalates ? 'pain' : 'niggle';
}

/**
 * Sorted key sets of each contracted shape. `RunReview` = envelope (5) + 17,
 * `StrengthExerciseReview` = 9 (no envelope), `StrengthReview` = envelope + 14,
 * `NextDayFollowUp` = envelope + 4, `WeeklyReview` = envelope + 7.
 */
export const PAIN_ENTRY_KEYS = ['area', 'character', 'effect', 'severity', 'side', 'when'] as const;

export const RUN_REVIEW_KEYS = [
  ...ENVELOPE_KEYS,
  'activityId',
  'challenges',
  'completion',
  'completionReason',
  'feltStrength',
  'lateByHours',
  'legSoreness',
  'note',
  'pain',
  'painLabel',
  'painLevel',
  'plannedSessionId',
  'reviewedAt',
  'rpe',
  'sessionDate',
  'sleepQuality',
  'tank',
] as const;

export const STRENGTH_EXERCISE_REVIEW_KEYS = [
  'difficulty',
  'exerciseId',
  'extraSetsPossible',
  'form',
  'jointDiscomfort',
  'repsInReserve',
  'sets',
  'skipReason',
  'skipped',
] as const;

export const STRENGTH_REVIEW_KEYS = [
  ...ENVELOPE_KEYS,
  'challenges',
  'date',
  'energyBefore',
  'exercises',
  'lateByHours',
  'note',
  'pain',
  'painLabel',
  'painLevel',
  'plannedSessionId',
  'reviewedAt',
  'rpe',
  'strengthFeel',
  'template',
] as const;

export const NEXT_DAY_FOLLOW_UP_KEYS = [
  ...ENVELOPE_KEYS,
  'areas',
  'date',
  'legSoreness',
  'strengthReviewId',
] as const;

export const WEEKLY_REVIEW_KEYS = [
  ...ENVELOPE_KEYS,
  'energy',
  'motivation',
  'note',
  'sleepAvg',
  'stress',
  'topChallenge',
  'weekNo',
] as const;

/** REQ-F09-1 / AC-F09-8 — one valid `PainEntry`. */
export function validPainEntry(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { area: 'knee', side: 'left', severity: 2, effect: 'none', ...overrides };
}

/** The same entry with both optional blocks present. */
export function fullPainEntry(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    ...validPainEntry(),
    character: 'ache',
    when: 'during',
    effect: 'changed_form',
    ...overrides,
  };
}

/** AC-F09-1 — the minimal quick run review (every required key, no optionals). */
export function quickRunReview(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    ...envelope(),
    plannedSessionId: null,
    activityId: null,
    sessionDate: '2026-12-06',
    reviewedAt: REVIEWED_AT,
    lateByHours: 0,
    feltStrength: 3,
    rpe: 6,
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    challenges: [],
    ...overrides,
  };
}

/** AC-F09-1 — the full run review (completion, reason, pain, soreness, tank, sleep, note). */
export function fullRunReview(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return quickRunReview({
    plannedSessionId: VALID_ULID,
    activityId: SECOND_ULID,
    completion: 'shortened',
    completionReason: 'time',
    painLabel: 'niggle',
    pain: [fullPainEntry({ severity: 3, character: 'ache', effect: 'none' })],
    painLevel: 'niggle',
    legSoreness: 2,
    challenges: ['legs_heavy', 'sleep_stress'],
    tank: 'little',
    sleepQuality: 4,
    note: 'cut the last interval short because of traffic',
    ...overrides,
  });
}

/** AC-F09-2 — the skipped run review (§2.1: only reason, pain and note are asked). */
export function skippedRunReview(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return quickRunReview({
    completion: 'skipped',
    completionReason: 'pain',
    feltStrength: null,
    rpe: null,
    note: 'knee was sore walking down the stairs',
    ...overrides,
  });
}

/** REQ-F09-4 / §5 `StrengthSet` (F04 shape, reused verbatim). */
export function validStrengthSet(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    setNo: 1,
    plannedReps: 10,
    plannedWeightKg: 40,
    reps: 10,
    weightKg: 40,
    done: true,
    ...overrides,
  };
}

/** REQ-F09-4 — one valid `StrengthExerciseReview`, completed. */
export function validExerciseReview(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    exerciseId: 'goblet-squat',
    skipped: false,
    sets: [validStrengthSet(), validStrengthSet({ setNo: 2 })],
    repsInReserve: 2,
    extraSetsPossible: 1,
    form: 'clean',
    difficulty: 'as_expected',
    jointDiscomfort: null,
    ...overrides,
  };
}

/** REQ-F09-4 — the minimal `StrengthExerciseReview` (required keys only). */
export function minimalExerciseReview(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return { exerciseId: 'goblet-squat', sets: [validStrengthSet()], ...overrides };
}

/** REQ-F09-5 / AC-F09-10 — `StrengthReview` template A with two exercises. */
export function strengthReviewFixture(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    ...envelope(),
    plannedSessionId: null,
    date: '2026-12-07',
    template: 'A',
    exercises: [validExerciseReview(), validExerciseReview({ exerciseId: 'bench-press' })],
    strengthFeel: 3,
    rpe: 6,
    energyBefore: 2,
    challenges: ['low_energy'],
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    reviewedAt: REVIEWED_AT,
    lateByHours: 0,
    ...overrides,
  };
}

/** REQ-F09-6 / AC-F09-11 — one valid `NextDayFollowUp`. */
export function nextDayFixture(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    ...envelope(),
    strengthReviewId: VALID_ULID,
    date: '2026-12-08',
    legSoreness: 2,
    areas: ['quads', 'calves'],
    ...overrides,
  };
}

/** REQ-F09-7 / AC-F09-12 — one valid `WeeklyReview` with the optional blocks present. */
export function weeklyReviewFixture(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    ...envelope(),
    weekNo: 12,
    energy: 3,
    motivation: 4,
    sleepAvg: 3,
    stress: 2,
    topChallenge: 'sleep_stress',
    note: 'solid week, legs came round by Sunday',
    ...overrides,
  };
}

/** Minimal structural schema surface used by the rejection helpers. */
export interface Parseable {
  safeParse(value: unknown): { success: boolean };
}

/** One issue as reported by zod. */
export interface IssueLike {
  path: Array<string | number>;
  message: string;
  code?: string;
  keys?: string[];
}

/** Extract the issues of a failing parse, failing loudly if it unexpectedly passed. */
export function issuesOf(schema: Parseable, value: unknown, label: string): IssueLike[] {
  return issuesOfOrThrow(schema, value, label).issues;
}

function issuesOfOrThrow(
  schema: Parseable,
  value: unknown,
  label: string,
): { issues: IssueLike[] } {
  const result = schema.safeParse(value) as {
    success: boolean;
    error?: { issues: IssueLike[] };
  };
  if (result.success) {
    throw new Error(`expected ${label} to be rejected, but it parsed`);
  }
  return { issues: result.error?.issues ?? [] };
}

/** The parsed data of a successful parse, failing loudly on rejection. */
export function parsedOf(schema: Parseable, value: unknown, label: string): unknown {
  const result = schema.safeParse(value) as { success: boolean; data?: unknown; error?: unknown };
  if (!result.success) {
    throw new Error(
      `expected ${label} to parse, got: ${JSON.stringify(
        (result.error as { issues?: IssueLike[] } | undefined)?.issues ?? result.error,
      )}`,
    );
  }
  return result.data;
}

/** Assert a value parses. */
export function expectAccepts(schema: Parseable, value: unknown, label: string): unknown {
  return parsedOf(schema, value, label);
}

/** AC-F09-13 — every rejection carries a path array and a non-empty message. */
export function expectReadableIssues(issues: IssueLike[], label: string): void {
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

/** Assert a value is rejected and every issue is readable (AC-F09-13). */
export function expectRejects(schema: Parseable, value: unknown, label: string): IssueLike[] {
  const issues = issuesOf(schema, value, label);
  expectReadableIssues(issues, label);
  return issues;
}

/** Assert a value is rejected with an issue on the given (joined) field path. */
export function expectIssueAtPath(
  schema: Parseable,
  value: unknown,
  path: string,
  label: string,
): IssueLike {
  const issues = expectRejects(schema, value, label);
  const match = issues.find((issue) => issue.path.join('.') === path);
  if (!match) {
    throw new Error(
      `expected ${label} to report an issue at path "${path}", got: ${JSON.stringify(
        issues.map((issue) => `${issue.path.join('.')}: ${issue.message}`),
      )}`,
    );
  }
  return match;
}

/**
 * Assert a strict-object unknown-key rejection: zod reports
 * `unrecognized_keys` on the parent object path (root = '') with the key in
 * `issue.keys` and in the message (DR-25 B).
 */
export function expectUnrecognizedKey(
  schema: Parseable,
  value: unknown,
  key: string,
  parentPath: string,
  label: string,
): void {
  const issues = expectRejects(schema, value, label);
  const match = issues.find(
    (issue) =>
      issue.code === 'unrecognized_keys' &&
      issue.path.join('.') === parentPath &&
      (issue.keys ?? []).includes(key) &&
      issue.message.includes(key),
  );
  if (!match) {
    throw new Error(
      `expected ${label} to report an unrecognized "${key}" key at path "${parentPath}", got: ${JSON.stringify(
        issues.map((issue) => ({
          path: issue.path.join('.'),
          code: issue.code,
          keys: issue.keys,
          message: issue.message,
        })),
      )}`,
    );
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

/** All C0/C1 control code points except the two `safeTextSchema` keeps (`\n`, `\t`). */
export const STRIPPED_CONTROL_CODE_POINTS: number[] = [
  ...Array.from({ length: 32 }, (_, index) => index),
  ...Array.from({ length: 33 }, (_, index) => 0x7f + index),
].filter((codePoint) => codePoint !== 0x0a && codePoint !== 0x09);

/** True when `text` still carries a control character that must be stripped. */
export function hasStrippedControlChar(text: string): boolean {
  return [...text].some((character) =>
    STRIPPED_CONTROL_CODE_POINTS.includes(character.codePointAt(0) ?? -1),
  );
}
