/**
 * F05 — Shared fixtures and independent oracles for the `Template`,
 * `PlannedSession`, `PlanWeek` and `Plan` acceptance tests.
 *
 * Everything here is synthesised from the feature card
 * (`docs/reports/phase-02/features/F05-template-plan-session-schemas.md`),
 * `COACH_APP_BUILD_PLAN_V2.md` §4.1/§4.2 and `docs/reports/decisions.md`
 * DR-17/DR-18. No value is copied out of the implementation under test.
 * Deterministic: fixed literals, a seeded PRNG (`mulberry32`), no network, no
 * repository writes, no clock.
 */

/** A canonical 26-character Crockford-base32 ULID (first char 0-7), per F01. */
export const VALID_ULID = '01ARZ3NDEKTSV4RRFFQ69G5FAV';

/** Further canonical ULIDs, one per planned session fixture. */
export const SECOND_ULID = '01ARZ3NDEKTSV4RRFFQ69G5FAW';
export const THIRD_ULID = '01ARZ3NDEKTSV4RRFFQ69G5FAX';
export const FOURTH_ULID = '01ARZ3NDEKTSV4RRFFQ69G5FAY';
export const FIFTH_ULID = '01ARZ3NDEKTSV4RRFFQ69G5FAZ';
export const SIXTH_ULID = '01ARZ3NDEKTSV4RRFFQ69G5FB0';

/** The ULID grammar the F01 record envelope fixes (`^[0-7][0-9A-HJKMNP-TV-Z]{25}$`). */
export const ULID_PATTERN = /^[0-7][0-9A-HJKMNP-TV-Z]{25}$/;

/** Fixed record envelope shared by the `Plan` schema (DR-17). */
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

/** Sorted shape keys of `templateSchema` — exactly the §4.1 document keys (DR-18). */
export const TEMPLATE_KEYS = [
  'author',
  'constraints',
  'id',
  'name',
  'phases',
  'progression',
  'runsPerWeek',
  'schemaVersion',
  'sessions',
  'target',
  'tests',
  'weekPattern',
  'weeks',
] as const;

/** Sorted shape keys of `plannedTargetSchema` (REQ-F05-4). */
export const PLANNED_TARGET_KEYS = ['label', 'paceSecPerKm'] as const;

/** Sorted shape keys of `plannedSessionSchema` (REQ-F05-4: 11 keys, no timestamps). */
export const PLANNED_SESSION_KEYS = [
  'date',
  'day',
  'id',
  'kind',
  'plannedDistanceM',
  'slot',
  'strengthTemplate',
  'targets',
  'templateSessionId',
  'title',
  'weekNo',
] as const;

/** Sorted shape keys of `planWeekSchema` (REQ-F05-5). */
export const PLAN_WEEK_KEYS = [
  'isRecovery',
  'phase',
  'plannedKm',
  'sessions',
  'startDate',
  'weekNo',
] as const;

/** Sorted shape keys of `planSchema` — the five envelope fields + REQ-F05-6 fields. */
export const PLAN_KEYS = [
  'createdAt',
  'deletedAt',
  'id',
  'inputHash',
  'schemaVersion',
  'templateId',
  'updatedAt',
  'version',
  'weeks',
] as const;

/** The four `PlanWeek.phase` names (Review Spec §6.2, DR-18). */
export const PHASES = ['base', 'build', 'peak', 'taper'] as const;

/** The three `PlannedSession.slot` values (REQ-F05-4). */
export const PLANNED_SLOTS = ['quality', 'long', 'strength'] as const;

/** The two template-session slots (REQ-F05-1: template sessions are runs only). */
export const TEMPLATE_SESSION_SLOTS = ['quality', 'long'] as const;

/** The seven weekdays the F01 `weekdaySchema` accepts. */
export const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;

/** The three strength templates (Appendix D / F04 `strengthTemplateSchema`). */
export const STRENGTH_TEMPLATES = ['A', 'B', 'C'] as const;

/** The five runtime symbols REQ-F05-8 adds to the barrel, plus `templateSchema`. */
export const F05_BARREL_RUNTIME = [
  'TEMPLATE_SCHEMA_VERSION',
  'templateSchema',
  'plannedTargetSchema',
  'plannedSessionSchema',
  'planWeekSchema',
  'planSchema',
] as const;

/**
 * The `COACH_APP_BUILD_PLAN_V2.md` §4.1 example template, verbatim: four
 * sessions, the `tests` entry with `week: 'fraction:0.55'`, the expression
 * `startKm`, the `fill`/`progress`/`progress-8` distance tokens and
 * `pace: 'threshold+5s'` (AC-F05-1).
 */
export const SPEC_TEMPLATE = {
  schemaVersion: 1,
  id: 'marathon-2day-v1',
  name: 'Marathon, 2 runs per week',
  author: 'owner',
  target: { distance_m: 42195 },
  runsPerWeek: 2,
  weeks: { min: 20, ideal: 30, max: 40 },
  constraints: {
    maxWeeklyIncreasePct: 10,
    allowLongRunShareAbove: 0.6,
    recoveryWeekEvery: 4,
    recoveryWeekFactor: 0.7,
    maxLongRunKm: 30,
    taperWeeks: 3,
  },
  weekPattern: { quality: 'sat', long: 'sun', strength: ['mon', 'wed', 'thu'] },
  phases: [
    { name: 'base', fraction: 0.5 },
    { name: 'build', fraction: 0.35 },
    { name: 'peak', fraction: 0.1 },
    { name: 'taper', fraction: 0.05 },
  ],
  progression: {
    long: { startKm: 'max(longestRecentRunKm + 1, 10)', peakKm: 30, stepKm: 1 },
    quality: { startKm: 6, peakKm: 14 },
  },
  sessions: [
    {
      id: 'q-base-strides',
      phase: 'base',
      slot: 'quality',
      kind: 'easy',
      segments: [
        { type: 'easy', distanceKm: 'fill' },
        { type: 'strides', count: 4, seconds: 20 },
      ],
    },
    {
      id: 'q-base-tempo',
      phase: 'base',
      slot: 'quality',
      kind: 'quality',
      segments: [
        { type: 'warmup', distanceKm: 1.5, pace: 'easy_slow' },
        { type: 'tempo', distanceKm: 'progress', pace: 'threshold+5s' },
        { type: 'cooldown', distanceKm: 1.5, pace: 'easy_slow' },
      ],
    },
    {
      id: 'l-easy',
      phase: 'base',
      slot: 'long',
      kind: 'long',
      segments: [{ type: 'easy', distanceKm: 'progress', pace: 'easy_slow' }],
    },
    {
      id: 'l-mp-finish',
      phase: 'peak',
      slot: 'long',
      kind: 'long',
      segments: [
        { type: 'easy', distanceKm: 'progress-8', pace: 'easy_slow' },
        { type: 'marathon', distanceKm: 8, pace: 'goal' },
      ],
    },
  ],
  tests: [{ week: 'fraction:0.55', kind: 'race', distance_m: 21097, label: 'Half marathon test' }],
} as const;

/** Deep copy of any JSON-shaped fixture (structuredClone, no shared state). */
export function clone<T>(value: T): T {
  return structuredClone(value);
}

/** The §4.1 example template as a mutable record, with top-level overrides. */
export function template(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { ...(clone(SPEC_TEMPLATE) as unknown as Record<string, unknown>), ...overrides };
}

/**
 * A minimal template that has neither `tests` nor `author` (AC-F05-1's second
 * happy-path vector) and no `progression.quality.stepKm`.
 */
export function minimalTemplate(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    schemaVersion: 1,
    id: '5k-3day-v1',
    name: '5K, 3 runs per week',
    target: { distance_m: 5000 },
    runsPerWeek: 3,
    weeks: { min: 4, ideal: 6, max: 8 },
    constraints: {
      maxWeeklyIncreasePct: 10,
      allowLongRunShareAbove: 0.35,
      recoveryWeekEvery: 4,
      recoveryWeekFactor: 0.8,
      maxLongRunKm: 10,
      taperWeeks: 1,
    },
    weekPattern: { quality: 'tue', long: 'sun', strength: [] },
    phases: [
      { name: 'base', fraction: 0.6 },
      { name: 'build', fraction: 0.3 },
      { name: 'taper', fraction: 0.1 },
    ],
    progression: {
      long: { startKm: 4, peakKm: 10, stepKm: 0.5 },
      quality: { startKm: 2, peakKm: 6 },
    },
    sessions: [
      {
        id: 'q-5k',
        phase: 'build',
        slot: 'quality',
        kind: 'interval',
        segments: [{ type: 'interval', distanceKm: 'progress', pace: 'interval' }],
      },
      {
        id: 'l-5k',
        phase: 'base',
        slot: 'long',
        kind: 'long',
        segments: [{ type: 'easy', distanceKm: 'progress', pace: 'easy_slow' }],
      },
    ],
    ...overrides,
  };
}

/** REQ-F05-4 one planned target (the spec's "target paces"). */
export function plannedTarget(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return { label: 'threshold', paceSecPerKm: 285, ...overrides };
}

/** AC-F05-4 one quality session inside a plan. */
export function qualitySession(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: VALID_ULID,
    weekNo: 1,
    day: 'sat',
    date: '2026-12-12',
    slot: 'quality',
    kind: 'quality',
    title: 'Tempo 3 x 8 min',
    plannedDistanceM: 12000,
    targets: [plannedTarget()],
    strengthTemplate: null,
    templateSessionId: 'q-base-tempo',
    ...overrides,
  };
}

/** AC-F05-4 one long session inside a plan. */
export function longSession(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: SECOND_ULID,
    weekNo: 1,
    day: 'sun',
    date: '2026-12-13',
    slot: 'long',
    kind: 'long',
    title: 'Long run 18 km',
    plannedDistanceM: 18000,
    targets: [plannedTarget({ label: 'long', paceSecPerKm: 330 })],
    strengthTemplate: null,
    templateSessionId: 'l-easy',
    ...overrides,
  };
}

/** AC-F05-4 / REQ-F05-7 one strength session with its template link. */
export function strengthSession(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: THIRD_ULID,
    weekNo: 1,
    day: 'mon',
    date: '2026-12-14',
    slot: 'strength',
    kind: 'strength',
    title: 'Strength A — heavy lower body',
    plannedDistanceM: 0,
    targets: [],
    strengthTemplate: 'A',
    templateSessionId: null,
    ...overrides,
  };
}

/** REQ-F05-5 one valid plan week with a quality, a long and a strength session. */
export function planWeek(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    weekNo: 1,
    phase: 'base',
    startDate: '2026-12-07',
    plannedKm: 42,
    isRecovery: false,
    sessions: [qualitySession(), longSession(), strengthSession()],
    ...overrides,
  };
}

/** REQ-F05-5 the second (recovery) week, so a plan can carry two weeks. */
export function recoveryWeek(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    weekNo: 2,
    phase: 'base',
    startDate: '2026-12-14',
    plannedKm: 29.4,
    isRecovery: true,
    sessions: [
      qualitySession({
        id: FOURTH_ULID,
        weekNo: 2,
        date: '2026-12-19',
        plannedDistanceM: 8000,
      }),
      longSession({ id: FIFTH_ULID, weekNo: 2, date: '2026-12-20', plannedDistanceM: 12000 }),
      strengthSession({ id: SIXTH_ULID, weekNo: 2, date: '2026-12-21' }),
    ],
    ...overrides,
  };
}

/** AC-F05-4 a valid `Plan`: envelope + templateId + version 1 + inputHash + two weeks. */
export function plan(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    ...envelope(),
    templateId: 'marathon-2day-v1',
    version: 1,
    inputHash: '9f86d081884c7d659a2feaa0c55ad015a3bf4f1b2b0b822cd15d6c15b0f00a08',
    weeks: [planWeek(), recoveryWeek()],
    ...overrides,
  };
}

/**
 * A deep-cloned copy of `base` with `path` (dot-separated, array indices as
 * numbers) set to `value`. Used for rejection vectors and unknown-key probes.
 */
export function withPath(base: unknown, path: string, value: unknown): unknown {
  const copy = structuredClone(base);
  const segments = path.split('.').filter((segment) => segment.length > 0);
  let cursor: unknown = copy;
  for (let index = 0; index < segments.length - 1; index += 1) {
    cursor = step(cursor, segments[index]);
  }
  const last = segments[segments.length - 1];
  if (Array.isArray(cursor)) {
    cursor[Number(last)] = value;
  } else {
    (cursor as Record<string, unknown>)[last] = value;
  }
  return copy;
}

/** A deep-cloned copy of `base` with `path` removed (missing-field vector). */
export function withoutPath(base: unknown, path: string): unknown {
  const copy = structuredClone(base);
  const segments = path.split('.').filter((segment) => segment.length > 0);
  let cursor: unknown = copy;
  for (let index = 0; index < segments.length - 1; index += 1) {
    cursor = step(cursor, segments[index]);
  }
  const last = segments[segments.length - 1];
  if (Array.isArray(cursor)) {
    cursor.splice(Number(last), 1);
  } else {
    delete (cursor as Record<string, unknown>)[last];
  }
  return copy;
}

function step(cursor: unknown, key: string): unknown {
  if (Array.isArray(cursor)) {
    return cursor[Number(key)];
  }
  return (cursor as Record<string, unknown>)[key];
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

/** Assert a value is rejected and return the joined issue paths for inspection. */
export function rejectPaths(schema: Parseable, value: unknown, label: string): string[] {
  return issuesOf(schema, value, label).map((issue) => issue.path.join('.'));
}

/**
 * AC-F05-9: every reported issue carries a readable field path (array) and a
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
 * Assert the value is rejected, that an issue is reported on the expected field
 * path, and that every issue is readable (AC-F05-2/5/6/7/9).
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

/** Deterministic float in [min, max) from a PRNG. */
export function randomFloat(next: () => number, min: number, max: number): number {
  return min + next() * (max - min);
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

/** A string of exactly `length` printable characters (over-length vectors). */
export function longString(length: number): string {
  return 'x'.repeat(length);
}

/**
 * The eval-like / HTML payloads the security requirement uses (REQ-F05-3,
 * Required Test Coverage "security/XSS"): they must be accepted as plain data
 * and never executed.
 */
export const PAYLOADS = [
  "eval('1+1')",
  '${process.exit()}',
  '<script>alert(1)</script>',
  'Function("return 1")()',
  '"><img src=x onerror=alert(1)>',
] as const;
