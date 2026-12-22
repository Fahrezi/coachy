/**
 * F04 — synthetic fixtures for manual entry, planned-session matching and backfill.
 *
 * Every value here is derived from the feature card
 * (`docs/reports/phase-06/features/F04-manual-entry-matching-and-backfill.md`: REQ-F04-1..10,
 * AC-F04-1..12), the Phase 06 plan §Interface Contracts, DR-75 items 3-6 and 9-11, DR-76
 * item 1 and the Phase 2/4 schemas (`packages/shared/src/domain/plan.ts`,
 * `.../activity.ts`) — never from the F04 implementation, which is written in parallel.
 *
 * Determinism (card §Required Test Coverage): the clock (`now`), the timezone and the store are
 * injected, every date is fixed, there is no network, no IndexedDB and no real health data
 * (AGENTS).
 *
 * `Asia/Jakarta` is UTC+7 all year, so `FIXED_NOW` is `17:00` on `TODAY` and the datetime-local
 * values in the suites convert to exact instants with no DST ambiguity.
 */
import type { Activity, Plan, PlannedSession, PlanWeek, Weekday } from '@coach/shared';

/* -------------------------------------------------------------------------- */
/* Fixed clock, zone and dates                                                */
/* -------------------------------------------------------------------------- */

/** The injected `now()` instant (REQ-F04-8: `today` is derived from it, never read from a clock). */
export const FIXED_NOW = '2026-12-06T10:00:00.000Z';

/** The injected IANA zone (DR-75 item 6: an explicit zone, never the process `TZ`). */
export const FIXED_TIME_ZONE = 'Asia/Jakarta';

/** `FIXED_NOW` in `Asia/Jakarta` (17:00 on 2026-12-06) — the `today` the page must use. */
export const TODAY = '2026-12-06';

/** A local date strictly before `TODAY`. */
export const PAST_DATE = '2026-12-01';

/** A local date strictly after `TODAY`. */
export const FUTURE_DATE = '2026-12-20';

/** The activity instant used by the two-zone pair (AC-F04-6): `17:30Z`. */
export const ZONE_PAIR_INSTANT = '2026-12-22T17:30:00.000Z';

/** `ZONE_PAIR_INSTANT` in `Asia/Jakarta` (UTC+7): the next local day. */
export const ZONE_PAIR_JAKARTA_DATE = '2026-12-23';

/** `ZONE_PAIR_INSTANT` in `UTC`: the same UTC day. */
export const ZONE_PAIR_UTC_DATE = '2026-12-22';

/** A backfill date before the app, before the plan and before any realistic import (REQ-F04-3). */
export const BACKFILL_DATE = '2020-03-14';

/** The datetime-local spelling of `FIXED_NOW` in `Asia/Jakarta` plus `minutes` (AC-F04-3). */
export function localInputAt(minutesAhead: number): string {
  const local = Date.parse(FIXED_NOW) + 7 * 3_600_000 + minutesAhead * 60_000;
  const iso = new Date(local).toISOString();

  return `${iso.slice(0, 10)}T${iso.slice(11, 16)}`;
}

/* -------------------------------------------------------------------------- */
/* ULIDs                                                                      */
/* -------------------------------------------------------------------------- */

/**
 * A canonical 26-character ULID: a fixed 24-character prefix plus a 2-character suffix whose
 * code-unit order is the argument's order (`A1` < `A2`), which is what the tie-break rules need.
 */
export function ulid(suffix: string): string {
  const value = `01JQ${'0'.repeat(20)}${suffix}`;

  if (value.length !== 26) {
    throw new Error(`fixture ULID must be 26 characters, got ${String(value.length)}`);
  }

  return value;
}

/* -------------------------------------------------------------------------- */
/* Planned sessions and plans (Phase 4 schema, read-only in Phase 6)          */
/* -------------------------------------------------------------------------- */

const WEEKDAY_IDS: readonly Weekday[] = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

/** The weekday id of a local date (fixed string parsing only — no clock is read). */
export function weekdayOf(date: string): Weekday {
  const day = new Date(`${date}T00:00:00.000Z`).getUTCDay();

  return WEEKDAY_IDS[day] ?? 'mon';
}

/** One planned session, described the way a test wants to think about it. */
export interface SessionSpec {
  /** The 2-character ULID suffix (`'A1'`), so ids stay ordered and readable. */
  readonly id: string;
  readonly date: string;
  readonly weekNo?: number;
  readonly slot?: 'quality' | 'long' | 'strength';
  readonly kind?: string;
  readonly title?: string;
  readonly plannedDistanceM?: number;
  readonly strengthTemplate?: 'A' | 'B' | 'C' | null;
}

/**
 * A valid `PlannedSession` (Phase 4 `plannedSessionSchema`).
 *
 * The cross-field rule the schema enforces is honoured here: `strengthTemplate` is non-null
 * exactly when `slot === 'strength'`, so a strength fixture is a strength session and a run
 * fixture carries no template.
 */
export function makeSession(spec: SessionSpec): PlannedSession {
  const slot = spec.slot ?? 'quality';
  const strengthTemplate =
    spec.strengthTemplate === undefined
      ? slot === 'strength'
        ? 'A'
        : null
      : spec.strengthTemplate;

  return {
    id: ulid(spec.id),
    weekNo: spec.weekNo ?? 1,
    day: weekdayOf(spec.date),
    date: spec.date,
    slot,
    kind: spec.kind ?? (slot === 'strength' ? 'strength' : 'easy'),
    title: spec.title ?? (slot === 'strength' ? 'Synthetic strength' : 'Synthetic easy run'),
    plannedDistanceM: spec.plannedDistanceM ?? 10_000,
    targets: [],
    strengthTemplate,
    templateSessionId: null,
  };
}

/** The ULID a `SessionSpec` mints (`makePlanFromSessions(...)`'s session id). */
export function sessionId(suffix: string): string {
  return ulid(suffix);
}

/**
 * A valid `Plan` holding the given sessions.
 *
 * Sessions are grouped into weeks by `weekNo` (ascending) and ordered by date, which is *not*
 * the order a test passes them in — so a suite that expects the contract's ordering has to
 * assert it rather than inherit it.
 */
export function makePlanFromSessions(
  specs: readonly SessionSpec[],
  overrides: Partial<Plan> = {},
): Plan {
  const byWeek = new Map<number, PlannedSession[]>();

  for (const spec of specs) {
    const session = makeSession(spec);
    const sessions = byWeek.get(session.weekNo) ?? [];
    sessions.push(session);
    byWeek.set(session.weekNo, sessions);
  }

  const weeks: PlanWeek[] = [...byWeek.entries()]
    .sort((left, right) => left[0] - right[0])
    .map(([weekNo, sessions]) => {
      const ordered = [...sessions].sort((left, right) =>
        left.date < right.date ? -1 : left.date > right.date ? 1 : 0,
      );
      const startDate = ordered[0]?.date;

      if (startDate === undefined) {
        throw new Error(`week ${String(weekNo)} of the fixture plan holds no session`);
      }

      const totalDistanceM = ordered.reduce((sum, session) => sum + session.plannedDistanceM, 0);

      return {
        weekNo,
        phase: 'base' as const,
        startDate,
        plannedKm: Math.round(totalDistanceM / 100) / 10,
        isRecovery: false,
        sessions: ordered,
      };
    });

  return {
    id: ulid('P1'),
    schemaVersion: 1,
    createdAt: FIXED_NOW,
    updatedAt: FIXED_NOW,
    deletedAt: null,
    templateId: 'synthetic-phase-06-template',
    version: 1,
    inputHash: 'synthetic-input-hash',
    weeks,
    ...overrides,
  };
}

/* -------------------------------------------------------------------------- */
/* Activities (Phase 2 `activitySchema`, unchanged in Phase 6)                */
/* -------------------------------------------------------------------------- */

/** A valid `Activity`. Every call returns a fresh object (nothing is shared between tests). */
export function makeActivity(overrides: Partial<Activity> = {}): Activity {
  return {
    id: ulid('B1'),
    schemaVersion: 1,
    createdAt: FIXED_NOW,
    updatedAt: FIXED_NOW,
    deletedAt: null,
    source: 'manual',
    startTime: `${PAST_DATE}T09:00:00.000Z`,
    localDate: PAST_DATE,
    distanceM: 7_000,
    movingTimeS: 2_400,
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

/** A same-local-date activity (start time inside the date, `localDate` exact). */
export function makeActivityOn(
  date: string,
  distanceM: number,
  overrides: Partial<Activity> = {},
): Activity {
  return makeActivity({
    localDate: date,
    startTime: `${date}T09:00:00.000Z`,
    distanceM,
    ...overrides,
  });
}

/* -------------------------------------------------------------------------- */
/* Result helpers                                                             */
/* -------------------------------------------------------------------------- */

/** The four statuses the card pins (REQ-F04-5). */
export type Status = 'done' | 'partial' | 'missed' | 'pending';

/**
 * The structural slice of `SessionMatch` the suites assert on.
 *
 * Declared here (not imported) so a missing/renamed export in the module under test fails in
 * the suites that call it, with the module's own error, instead of breaking every fixture.
 */
export interface MatchLike {
  readonly plannedSessionId: string;
  readonly weekNo: number;
  readonly date: string;
  readonly title: string;
  readonly plannedDistanceM: number;
  readonly status: Status;
  readonly activityIds: readonly string[];
  readonly ratio: number | null;
}

/** The single match for a planned session; a diagnostic listing what came back otherwise. */
export function matchFor(matches: readonly MatchLike[], plannedSessionId: string): MatchLike {
  const matchesForSession = matches.filter((match) => match.plannedSessionId === plannedSessionId);

  if (matchesForSession.length !== 1) {
    throw new Error(
      `expected exactly one match for ${plannedSessionId}, found ${String(
        matchesForSession.length,
      )}. Matches: ${JSON.stringify(
        matches.map((match) => ({
          id: match.plannedSessionId,
          date: match.date,
          status: match.status,
        })),
      )}`,
    );
  }

  return matchesForSession[0] as MatchLike;
}

/** `[sessionId, status]` pairs, for a compact whole-plan status assertion. */
export function statusesOf(
  matches: readonly MatchLike[],
  idsBySuffix: Readonly<Record<string, string>>,
): [string, Status][] {
  return matches.map((match) => [
    Object.entries(idsBySuffix).find(([, id]) => id === match.plannedSessionId)?.[0] ?? match.date,
    match.status,
  ]);
}

/* -------------------------------------------------------------------------- */
/* Untrusted text (AGENTS: free text is untrusted)                            */
/* -------------------------------------------------------------------------- */

/** Script payloads that must stay inert data when they travel through the manual form. */
export const XSS_PAYLOADS = [
  '<script>alert(1)</script>',
  '</script><img src=x onerror=alert(1)>',
  '"><svg onload=alert(1)>',
  'javascript:alert(1)',
] as const;

/** A note holding C0/C1 control characters; the shared text schema strips all but `\n`/`\t`. */
export const CONTROL_CHAR_NOTE = 'a\u0000b\u0001c\u001b\u007fd';

/** The same note after the shared text schema strips the control characters. */
export const CONTROL_CHAR_NOTE_CLEANED = 'abcd';

/* -------------------------------------------------------------------------- */
/* Manual-entry field labels (REQ-F04-1)                                      */
/* -------------------------------------------------------------------------- */

/**
 * Label matchers for the required manual-entry fields.
 *
 * The card pins "field labels" as user-visible strings but does not spell the label text out, so
 * each field is named by the word the card itself uses for it (`distance`, `duration`,
 * `avg HR`, `RPE`, `pain`, `notes`). A real missing field still fails, and the lookup helper
 * reports every label it did find.
 */
export const FIELD_LABELS = {
  distance: /distance/i,
  duration: /duration|moving time|time taken/i,
  avgHr: /heart rate|avg\.?\s*hr|\bhr\b/i,
  rpe: /\brpe\b|effort/i,
  pain: /pain/i,
  notes: /notes?\b|comment/i,
} as const;
