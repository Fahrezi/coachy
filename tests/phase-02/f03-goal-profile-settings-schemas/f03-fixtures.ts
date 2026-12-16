/**
 * F03 — Shared fixtures and independent oracles for the Goal / FitnessProfile /
 * RunResult / UserSettings acceptance tests.
 *
 * Everything here is synthesised from the feature card
 * (`docs/reports/phase-02/features/F03-goal-profile-settings-schemas.md`) and
 * from `COACH_APP_BUILD_PLAN_V2.md` Appendix A. No value is copied out of the
 * implementation under test. Deterministic: fixed clock literals, a seeded
 * PRNG (`mulberry32`), no network, no repository writes.
 */

/** A canonical 26-character Crockford-base32 ULID (first char 0-7), per F01. */
export const VALID_ULID = '01ARZ3NDEKTSV4RRFFQ69G5FAV';

/** Fixed record envelope shared by every F03 record schema (DR-17). */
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

/** AC-F03-1 minimal valid goal (envelope + distance/time/raceDate). */
export function validGoal(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    ...envelope(),
    distance_m: 42195,
    time_s: 14400,
    raceDate: '2027-06-20',
    ...overrides,
  };
}

/** AC-F03-5 valid run result (Appendix A half marathon, no envelope). */
export function validRunResult(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    distance_m: 21097.5,
    time_s: 8542,
    date: '2026-08-23',
    allOut: true,
    ...overrides,
  };
}

/** AC-F03-3 FitnessProfile from the Appendix A demo numbers, plus envelope. */
export function validProfile(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    ...envelope(),
    results: [validRunResult()],
    longestRecentRunKm: 12,
    avgWeeklyKm4w: 20,
    runsPerWeek: 2,
    runDays: ['sat', 'sun'],
    strengthDays: ['mon', 'wed', 'thu'],
    experienceMonths: 7,
    injuryHistory: 'none',
    ...overrides,
  };
}

/** AC-F03-6 exact settings vector from the feature card, plus envelope. */
export function validSettings(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    ...envelope(),
    timezone: 'Asia/Jakarta',
    units: 'metric',
    defaultSessionTimes: { quality: '05:30', long: '05:00', strength: '18:00' },
    ai: { enabled: false, monthlyCallBudget: 20 },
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
 * Assert a strict-object unknown-key rejection: zod reports an
 * `unrecognized_keys` issue on the parent object path (root = ''), with the
 * offending key in `issue.keys` and in the message.
 */
export function expectUnrecognizedKey(
  schema: Parseable,
  value: unknown,
  key: string,
  parentPath: string,
  label: string,
): void {
  const issues = issuesOf(schema, value, label);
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
  if (typeof match.message !== 'string' || match.message.length === 0) {
    throw new Error(`expected ${label} to carry a non-empty message`);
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

/** Fixed pool of real calendar dates (`YYYY-MM-DD`) for generated vectors. */
export const VALID_LOCAL_DATES = [
  '2024-02-29',
  '2025-01-01',
  '2025-12-31',
  '2026-08-23',
  '2027-06-20',
  '2027-11-07',
] as const;

/** The seven weekday tokens from the F01 `weekdaySchema` contract. */
export const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

/** Pick `count` distinct weekdays deterministically from a PRNG. */
export function distinctWeekdays(next: () => number, count: number): string[] {
  const pool = [...WEEKDAYS];
  const picked: string[] = [];
  for (let index = 0; index < count; index += 1) {
    const at = randomInt(next, 0, pool.length - 1);
    picked.push(pool.splice(at, 1)[0]);
  }
  return picked;
}
