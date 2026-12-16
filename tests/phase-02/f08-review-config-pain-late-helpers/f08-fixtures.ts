/**
 * F08 — Independent oracles and helpers for the `REVIEW_CONFIG`,
 * `derivePainLevel`, `computeLateByHours` and `isLateReview` acceptance suites.
 *
 * Every expected value below is copied from
 * `docs/reports/phase-02/features/F08-review-config-pain-late-helpers.md`
 * (REQ-F08-1..7, AC-F08-1..8), `COACH_APP_REVIEW_SPEC.md` §2.2, §4, §6.3 and
 * `docs/reports/decisions.md` DR-19, **before reading
 * `packages/shared/src/review/{config,pain,late}.ts`**. No value is imported
 * from the implementation under test.
 *
 * Deterministic: fixed literals, a seeded PRNG (`mulberry32`), no network, no
 * clock, synthetic data only.
 */

/** Review §6.3 / REQ-F08-1 — the config object written out from the spec. */
export const REVIEW_CONFIG_SPEC = {
  lateReviewMaxDays: 7,
  lateAfterHours: 12,
  pain: { painSeverityMin: 4, niggleMax: 3, sameAreaDays: 14 },
  challenge: { repeatCount: 3, window: 6, tipCooldownDays: 14 },
  strength: {
    rirProgressMin: 2,
    extraSetsMin: 2,
    rirAddSetMin: 3,
    maxSetsDefault: 4,
    upperStepKg: 2.5,
    lowerStepKg: 5,
    reduceWeightPct: [5, 10],
  },
  readiness: { lowFeel: 2, soreRed: 3, loadRatioAmber: 1.3 },
} as const;

/** REQ-F08-1 — exact top-level key set (six keys, no extra, no missing). */
export const REVIEW_CONFIG_TOP_KEYS = [
  'challenge',
  'lateAfterHours',
  'lateReviewMaxDays',
  'pain',
  'readiness',
  'strength',
] as const;

/** REQ-F08-1 — exact nested key sets. */
export const REVIEW_CONFIG_NESTED_KEYS = {
  pain: ['niggleMax', 'painSeverityMin', 'sameAreaDays'],
  challenge: ['repeatCount', 'tipCooldownDays', 'window'],
  strength: [
    'extraSetsMin',
    'lowerStepKg',
    'maxSetsDefault',
    'reduceWeightPct',
    'rirAddSetMin',
    'rirProgressMin',
    'upperStepKg',
  ],
  readiness: ['loadRatioAmber', 'lowFeel', 'soreRed'],
} as const;

/** §2.2 pain block — every character id the spec lists. */
export const SPEC_PAIN_CHARACTERS = [
  'ache',
  'sharp',
  'burning',
  'tightness',
  'stiffness',
  'other',
] as const;

/** §2.2 pain block — every effect id the spec lists. */
export const SPEC_PAIN_EFFECTS = ['none', 'changed_form', 'slowed', 'stopped'] as const;

/** §2.2 — the characters that make the derived level `pain` on their own. */
export const SPEC_ESCALATING_CHARACTERS = ['sharp', 'burning'] as const;

/** §2.2 — the effects that make the derived level `pain` on their own. */
export const SPEC_ESCALATING_EFFECTS = ['slowed', 'stopped'] as const;

/** §2.2 — `severity >= 4` (the spec's literal, also §6.3 `pain.painSeverityMin`). */
export const SPEC_PAIN_SEVERITY_MIN = 4;

/** §4 / §6.3 — the spec's `lateAfterHours` literal. */
export const SPEC_LATE_AFTER_HOURS = 12;

/** §6.3 — the spec's `lateReviewMaxDays` literal (7-day pending window). */
export const SPEC_LATE_REVIEW_MAX_DAYS = 7;

/** Structural entry shape the card contracts (REQ-F08-2). */
export interface PainEntrySample {
  severity: number;
  character?: string | null;
  effect: string;
  /** Extra fields `derivePainLevel` must ignore (REQ-F08-2). */
  area?: string;
  side?: string;
  when?: string;
  painLabel?: string;
}

export type PainLevelName = 'none' | 'niggle' | 'pain';

/** One row of the §2.2 table test (AC-F08-1). */
export interface PainTableRow {
  name: string;
  entries: readonly PainEntrySample[];
  expected: PainLevelName;
}

/**
 * AC-F08-1 — the §2.2 table. The first eight rows are the card's explicit
 * table; the rest extend the same rules to the remaining ids and boundaries.
 */
export const PAIN_TABLE_ROWS: readonly PainTableRow[] = [
  {
    name: "severity 3 + character 'ache' + effect 'none' -> niggle",
    entries: [{ severity: 3, character: 'ache', effect: 'none' }],
    expected: 'niggle',
  },
  {
    name: 'severity 4 -> pain',
    entries: [{ severity: 4, character: 'ache', effect: 'none' }],
    expected: 'pain',
  },
  {
    name: "severity 2 + character 'sharp' -> pain",
    entries: [{ severity: 2, character: 'sharp', effect: 'none' }],
    expected: 'pain',
  },
  {
    name: "severity 1 + effect 'slowed' -> pain",
    entries: [{ severity: 1, character: 'ache', effect: 'slowed' }],
    expected: 'pain',
  },
  {
    name: "severity 2 + effect 'stopped' -> pain",
    entries: [{ severity: 2, character: 'ache', effect: 'stopped' }],
    expected: 'pain',
  },
  {
    name: "severity 1 + character 'burning' -> pain",
    entries: [{ severity: 1, character: 'burning', effect: 'none' }],
    expected: 'pain',
  },
  {
    name: "severity 3 + effect 'changed_form' -> niggle",
    entries: [{ severity: 3, character: 'ache', effect: 'changed_form' }],
    expected: 'niggle',
  },
  {
    name: "severity 0 + effect 'none' -> niggle",
    entries: [{ severity: 0, character: 'ache', effect: 'none' }],
    expected: 'niggle',
  },
  {
    name: 'severity 0 with no character -> niggle',
    entries: [{ severity: 0, effect: 'none' }],
    expected: 'niggle',
  },
  {
    name: "severity 0 + character 'sharp' -> pain (character alone escalates)",
    entries: [{ severity: 0, character: 'sharp', effect: 'none' }],
    expected: 'pain',
  },
  {
    name: "severity 0 + effect 'stopped' -> pain (effect alone escalates)",
    entries: [{ severity: 0, character: 'tightness', effect: 'stopped' }],
    expected: 'pain',
  },
  {
    name: "severity 3 + character 'tightness' + effect 'none' -> niggle",
    entries: [{ severity: 3, character: 'tightness', effect: 'none' }],
    expected: 'niggle',
  },
  {
    name: "severity 3 + character 'stiffness' + effect 'changed_form' -> niggle",
    entries: [{ severity: 3, character: 'stiffness', effect: 'changed_form' }],
    expected: 'niggle',
  },
  {
    name: "severity 3 + character 'other' + effect 'none' -> niggle",
    entries: [{ severity: 3, character: 'other', effect: 'none' }],
    expected: 'niggle',
  },
  {
    name: 'severity 3 + null character + effect none -> niggle',
    entries: [{ severity: 3, character: null, effect: 'none' }],
    expected: 'niggle',
  },
  {
    name: 'severity 3 + undefined character + effect none -> niggle',
    entries: [{ severity: 3, character: undefined, effect: 'none' }],
    expected: 'niggle',
  },
  {
    name: 'severity 3 not enough, severity 4 enough (the §2.2 boundary)',
    entries: [{ severity: 3, effect: 'none' }],
    expected: 'niggle',
  },
  {
    name: 'severity 10 -> pain',
    entries: [{ severity: 10, character: 'ache', effect: 'none' }],
    expected: 'pain',
  },
  {
    name: 'empty list -> none',
    entries: [],
    expected: 'none',
  },
];

/**
 * Independent §2.2 oracle. Deliberately repeats the spec's literals (4, the two
 * escalating characters and the two escalating effects) instead of reading
 * `REVIEW_CONFIG`, so a wrong config value cannot move both sides together.
 */
export function expectedPainLevel(entries: readonly PainEntrySample[]): PainLevelName {
  if (entries.length === 0) {
    return 'none';
  }
  const escalates = entries.some(
    (entry) =>
      entry.severity >= SPEC_PAIN_SEVERITY_MIN ||
      entry.character === 'sharp' ||
      entry.character === 'burning' ||
      entry.effect === 'slowed' ||
      entry.effect === 'stopped',
  );
  return escalates ? 'pain' : 'niggle';
}

/** Fixed base instant for the late-review table: 2026-12-06T05:30:00.000Z. */
export const BASE_INSTANT_MS = Date.UTC(2026, 11, 6, 5, 30, 0, 0);

export const HOUR_MS = 3_600_000;
export const MINUTE_MS = 60_000;

/** `TZ`-independent ISO UTC rendering of an epoch-ms instant. */
export function isoOf(ms: number): string {
  return new Date(ms).toISOString();
}

/** One row of the AC-F08-5 table test. */
export interface LateTableRow {
  name: string;
  /** Offset added to `BASE_INSTANT_MS` to get the session end. */
  sessionEndOffsetMs: number;
  /** Offset added to the session end to get `reviewedAt`. */
  reviewedOffsetMs: number;
  expected: number;
}

const H = HOUR_MS;
const M = MINUTE_MS;
const S = 1000;
const D = 24 * H;

/** AC-F08-5 — the late-hours table (REQ-F08-3, DR-19). */
export const LATE_TABLE_ROWS: readonly LateTableRow[] = [
  { name: 'identical instants -> 0', sessionEndOffsetMs: 0, reviewedOffsetMs: 0, expected: 0 },
  {
    name: '1 s before the session end -> 0',
    sessionEndOffsetMs: 0,
    reviewedOffsetMs: -S,
    expected: 0,
  },
  {
    name: '1 h before the session end -> 0',
    sessionEndOffsetMs: 0,
    reviewedOffsetMs: -H,
    expected: 0,
  },
  {
    name: '12 h after the session end -> 12',
    sessionEndOffsetMs: 0,
    reviewedOffsetMs: 12 * H,
    expected: 12,
  },
  {
    name: '12 h 30 min after the session end -> 12.5',
    sessionEndOffsetMs: 0,
    reviewedOffsetMs: 12 * H + 30 * M,
    expected: 12.5,
  },
  {
    name: '7 days after the session end -> 168',
    sessionEndOffsetMs: 0,
    reviewedOffsetMs: 7 * D,
    expected: 168,
  },
  {
    name: '30 days after the session end -> 720',
    sessionEndOffsetMs: 0,
    reviewedOffsetMs: 30 * D,
    expected: 720,
  },
  {
    name: '1 minute after the session end -> 0.02 (rounded to 2 decimals)',
    sessionEndOffsetMs: 0,
    reviewedOffsetMs: M,
    expected: 0.02,
  },
  {
    name: '7 minutes after the session end -> 0.12',
    sessionEndOffsetMs: 0,
    reviewedOffsetMs: 7 * M,
    expected: 0.12,
  },
  {
    name: '1 ms after the session end -> 0',
    sessionEndOffsetMs: 0,
    reviewedOffsetMs: 1,
    expected: 0,
  },
  {
    name: '12 h 30 min 30 s after the session end -> 12.51',
    sessionEndOffsetMs: 0,
    reviewedOffsetMs: 12 * H + 30 * M + 30 * S,
    expected: 12.51,
  },
  {
    name: '13 h after the session end -> 13',
    sessionEndOffsetMs: 0,
    reviewedOffsetMs: 13 * H,
    expected: 13,
  },
  {
    name: 'a different base session end still gives 12 h',
    sessionEndOffsetMs: -400 * D,
    reviewedOffsetMs: 12 * H,
    expected: 12,
  },
];

/**
 * Independent `computeLateByHours` oracle: ms difference / 3 600 000 rounded to
 * two decimals, clamped at 0 when `reviewedAt` is not after `sessionEnd`.
 */
export function expectedLateByHours(sessionEndMs: number, reviewedAtMs: number): number {
  const diff = reviewedAtMs - sessionEndMs;
  if (diff <= 0) {
    return 0;
  }
  return Number((diff / HOUR_MS).toFixed(2));
}

/**
 * Both legitimate 2-decimal roundings of a positive difference (`toFixed` and
 * `Math.round`). The card says "rounded to 2 decimal places" and does not fix a
 * tie-break for exact halves, so the property test accepts either.
 */
export function lateRoundingCandidates(diffMs: number): number[] {
  if (diffMs <= 0) {
    return [0];
  }
  const hours = diffMs / HOUR_MS;
  return [Number(hours.toFixed(2)), Math.round(hours * 100) / 100];
}

/** AC-F08-6 — `'not-a-date'`, `''`, `new Date('x')` and the other invalid forms. */
export function invalidInstants(): unknown[] {
  return [
    'not-a-date',
    '',
    '   ',
    '2026-13-45T99:99:99Z',
    '2026-13-01T00:00:00Z',
    '2026-00-01T00:00:00Z',
    '2026-12-06T25:00:00Z',
    '2026-12-06T10:61:00Z',
    '2026-12-06T10:00:61Z',
    '2026-12-06T10:00:00+99:99',
    'December 6, 2026',
    new Date('x'),
    new Date(Number.NaN),
    null,
    undefined,
    123,
    0,
    true,
    {},
    [],
  ];
}

/**
 * Instants that name a date or time of day that does not exist. The package's
 * own `isoDateTimeSchema` (F01) rejects every one of these
 * (`isRealCalendarDate`), and `Date.parse` in V8 silently rolls them over to a
 * different day instead of returning `NaN` — so a helper that only checks the
 * shape plus `Date.parse` accepts them as some other instant.
 */
export function calendarImpossibleInstants(): string[] {
  return [
    '2026-02-30T10:00:00Z',
    '2026-02-29T10:00:00Z', // 2026 is not a leap year
    '2026-04-31T10:00:00Z',
    '2026-02-30T10:00:00+07:00',
    '2026-12-06T24:00:00Z',
  ];
}

/** §2.2 / §6.3 — the `lateAfterHours` threshold oracle for `isLateReview`. */
export function expectedIsLateReview(lateByHours: number, lateAfterHours: number): boolean {
  return lateByHours > lateAfterHours;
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
