/**
 * F04 — Shared fixtures and independent oracles for the `Activity` /
 * `ActivityLap` and `StrengthSession` / `StrengthExercise` / `StrengthSet`
 * acceptance tests.
 *
 * Everything here is synthesised from the feature card
 * (`docs/reports/phase-02/features/F04-activity-and-strength-schemas.md`),
 * `COACH_APP_REVIEW_SPEC.md` §5 (`StrengthSet`) and `docs/reports/decisions.md`
 * DR-17/DR-18. No value is copied out of the implementation under test.
 * Deterministic: fixed literals, a seeded PRNG (`mulberry32`), no network, no
 * repository writes.
 */

/** A canonical 26-character Crockford-base32 ULID (first char 0-7), per F01. */
export const VALID_ULID = '01ARZ3NDEKTSV4RRFFQ69G5FAV';

/** A second canonical ULID for `plannedSessionId` links. */
export const SECOND_ULID = '01ARZ3NDEKTSV4RRFFQ69G5FAW';

/** 64 lowercase hex characters — the contracted `fileSha256` vocabulary. */
export const VALID_SHA256 = '0123456789abcdef'.repeat(4);

/** Fixed record envelope shared by every F04 record schema (DR-17). */
export const ENVELOPE = {
  id: VALID_ULID,
  schemaVersion: 1,
  createdAt: '2026-12-06T05:30:00.000Z',
  updatedAt: '2026-12-06T05:30:00.000Z',
  deletedAt: null,
};

/** The five envelope field names, in contract order. */
export const ENVELOPE_KEYS = [
  'id',
  'schemaVersion',
  'createdAt',
  'updatedAt',
  'deletedAt',
] as const;

/** Fresh envelope copy (never share mutable state between tests). */
export function envelope(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { ...ENVELOPE, ...overrides };
}

/** REQ-F04-6 `source` values. */
export const SOURCES = ['manual', 'fit', 'gpx', 'tcx', 'strava'] as const;

/** REQ-F04-2 / Review §3.1 skip reasons. */
export const SKIP_REASONS = ['pain', 'no_equipment', 'time', 'tired', 'other'] as const;

/** REQ-F04-1 strength templates (Appendix D). */
export const TEMPLATES = ['A', 'B', 'C'] as const;

/** Sorted shape keys of `activityLapSchema` (REQ-F04-5, no envelope). */
export const LAP_KEYS = ['avgHr', 'distanceM', 'durationS', 'index'] as const;

/** Sorted shape keys of `activitySchema` (envelope + REQ-F04-6 fields). */
export const ACTIVITY_KEYS = [
  'avgHr',
  'cadence',
  'createdAt',
  'deletedAt',
  'distanceM',
  'elapsedTimeS',
  'elevationGainM',
  'fileSha256',
  'id',
  'laps',
  'localDate',
  'maxHr',
  'movingTimeS',
  'note',
  'painFlag',
  'plannedSessionId',
  'rpe',
  'schemaVersion',
  'source',
  'startTime',
  'updatedAt',
] as const;

/** Sorted shape keys of `strengthSetSchema` (Review §5 `StrengthSet`). */
export const STRENGTH_SET_KEYS = [
  'done',
  'plannedReps',
  'plannedWeightKg',
  'reps',
  'setNo',
  'weightKg',
] as const;

/** Sorted shape keys of `strengthExerciseSchema` (REQ-F04-3, no envelope). */
export const STRENGTH_EXERCISE_KEYS = [
  'exerciseId',
  'name',
  'sets',
  'skipReason',
  'skipped',
] as const;

/** Sorted shape keys of `strengthSessionSchema` (envelope + REQ-F04-4 fields). */
export const STRENGTH_SESSION_KEYS = [
  'createdAt',
  'date',
  'deletedAt',
  'exercises',
  'id',
  'note',
  'plannedSessionId',
  'schemaVersion',
  'template',
  'updatedAt',
] as const;

/** AC-F04-4 / REQ-F04-5 one valid lap. */
export function validLap(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    index: 1,
    distanceM: 1000,
    durationS: 302,
    avgHr: null,
    ...overrides,
  };
}

/** REQ-F04-5 lap in range on every field, so only the array bound can fail. */
export function lapAt(index: number): Record<string, unknown> {
  return { index: ((index - 1) % 500) + 1, distanceM: 1000, durationS: 300, avgHr: 148 };
}

/** AC-F04-1 minimal manual activity (envelope + the contracted nullable fields). */
export function validActivity(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    ...envelope(),
    source: 'manual',
    startTime: '2026-12-06T05:30:00.000Z',
    localDate: '2026-12-06',
    distanceM: 8000,
    movingTimeS: 2700,
    avgHr: null,
    maxHr: null,
    cadence: null,
    elevationGainM: null,
    rpe: null,
    painFlag: false,
    note: null,
    plannedSessionId: null,
    fileSha256: null,
    laps: [],
    ...overrides,
  };
}

/** AC-F04-1 file-imported activity with 3 laps and every metric set. */
export function importedActivity(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    ...envelope({ id: SECOND_ULID, createdAt: '2026-12-07T09:15:00.000Z' }),
    source: 'fit',
    startTime: '2026-12-06T22:45:00.000Z',
    localDate: '2026-12-07',
    distanceM: 14095.5,
    movingTimeS: 4222,
    elapsedTimeS: 4310,
    avgHr: 152,
    maxHr: 171,
    cadence: 178,
    elevationGainM: 96,
    rpe: 7,
    painFlag: true,
    note: 'felt strong on the last lap',
    plannedSessionId: VALID_ULID,
    fileSha256: VALID_SHA256,
    laps: [
      validLap({ index: 1, distanceM: 5000, durationS: 1490, avgHr: 148 }),
      validLap({ index: 2, distanceM: 5000, durationS: 1502, avgHr: 152 }),
      validLap({ index: 3, distanceM: 4095.5, durationS: 1230, avgHr: 158 }),
    ],
    ...overrides,
  };
}

/** AC-F04-7 one completed set in the Review §5 shape. */
export function validSet(overrides: Record<string, unknown> = {}): Record<string, unknown> {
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

/** REQ-F04-3 one completed exercise. */
export function validExercise(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    exerciseId: 'goblet-squat',
    name: 'Goblet squat',
    skipped: false,
    skipReason: null,
    sets: [validSet(), validSet({ setNo: 2 }), validSet({ setNo: 3 })],
    ...overrides,
  };
}

/** REQ-F04-3 one skipped exercise (valid cross-field pair). */
export function skippedExercise(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    exerciseId: 'romanian-deadlift',
    name: 'Romanian deadlift',
    skipped: true,
    skipReason: 'pain',
    sets: [],
    ...overrides,
  };
}

/** AC-F04-5 strength session template A with three exercises and one skipped. */
export function validSession(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    ...envelope(),
    date: '2026-12-07',
    template: 'A',
    plannedSessionId: VALID_ULID,
    exercises: [
      validExercise(),
      validExercise({ exerciseId: 'bench-press', name: 'Bench press' }),
      skippedExercise(),
    ],
    ...overrides,
  };
}

/** Minimal structural schema surface used by the rejection helpers. */
export interface Parseable {
  safeParse(value: unknown): { success: boolean };
}

/** One issue as reported by zod (`path` may be empty for root-level issues). */
export interface IssueLike {
  path: Array<string | number>;
  message: string;
  code?: string;
  keys?: string[];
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

/** Assert a value is rejected and return the joined issue paths for inspection. */
export function rejectPaths(schema: Parseable, value: unknown, label: string): string[] {
  return issuesOf(schema, value, label).map((issue) => issue.path.join('.'));
}

/**
 * AC-F04-10: every reported issue carries a readable field path (array) and a
 * non-empty message. Used after every rejection vector.
 */
export function assertReadableIssues(issues: IssueLike[], label: string): void {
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

/**
 * AC-F04-2/4/5/6/7 + AC-F04-10: assert the value is rejected, that an issue is
 * reported on the expected field path, and that every issue is readable.
 */
export function expectIssueAtPath(
  schema: Parseable,
  value: unknown,
  path: string,
  label: string,
): IssueLike {
  const issues = issuesOf(schema, value, label);
  assertReadableIssues(issues, label);
  const match = issues.find((issue) => issue.path.join('.') === path);
  if (!match) {
    throw new Error(
      `expected ${label} to report an issue at path "${path}", got paths: ${JSON.stringify(
        issues.map((issue) => issue.path.join('.')),
      )}`,
    );
  }
  return match;
}

/**
 * Assert a strict-object unknown-key rejection: zod reports an
 * `unrecognized_keys` issue on the parent object path (root = ''), with the
 * offending key in `issue.keys` and in the message (DR-25 B).
 */
export function expectUnrecognizedKey(
  schema: Parseable,
  value: unknown,
  key: string,
  parentPath: string,
  label: string,
): void {
  const issues = issuesOf(schema, value, label);
  assertReadableIssues(issues, label);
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
        issues.map((issue) => ({ path: issue.path.join('.'), code: issue.code, keys: issue.keys })),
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

/**
 * JSON serialisation with object keys sorted, so a deep-equality check compares
 * values and never the key insertion order of the parsed output.
 */
export function stableStringify(value: unknown): string {
  if (Array.isArray(value)) {
    return `[${value.map(stableStringify).join(',')}]`;
  }
  if (value !== null && typeof value === 'object') {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, entry]) => entry !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([key, entry]) => `${JSON.stringify(key)}:${stableStringify(entry)}`);
    return `{${entries.join(',')}}`;
  }
  return JSON.stringify(value) ?? 'undefined';
}
