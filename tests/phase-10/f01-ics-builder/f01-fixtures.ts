/**
 * Phase 10 F01 — deterministic fixtures for the `.ics` builder acceptance suite
 * (DR-120, DR-121, DR-122, DR-123).
 *
 * Fixed dates, fixed ULIDs, one fixed injected instant: no host clock, no
 * randomness, no network, no filesystem. Every expected wall time, duration and
 * description line is recomputed here from the F01 card and DR-122 — nothing is
 * copied out of the implementation under test. `formatPace` is imported from
 * `@coach/shared` because the contract names it as the target-pace formatter.
 *
 * Recorded readings of the contract where a phrase is terse (owner-overridable,
 * DR-122):
 * - the DESCRIPTION week line's `<x.x> km` is the **session's**
 *   `plannedDistanceM` in kilometres with one decimal (the card names only the
 *   phase as sourced from `plan.weeks`; a strength session with no distance
 *   renders `0.0 km`);
 * - a target with `paceSecPerKm: null` still gets its one line per target as
 *   `<label>: no target pace` (`formatPace` needs a number; the label is never
 *   dropped, and its pace is still ignored when picking the slowest non-null
 *   pace);
 * - "ISO-8601 instant" means a zoned instant: a bare local date or a local
 *   date-time without an offset is rejected.
 */
import { formatPace } from '@coach/shared';
import type { Plan, PlannedSession, PlanWeek } from '@coach/shared';
import type { PlanIcsInput, PlanIcsSessionTimes } from '@coach/planner';

/** Injected instant for DTSTAMP only (offset form, as `services.now()` returns). */
export const NOW = '2026-12-24T14:16:13+07:00';

/** `NOW` in the ICS basic UTC form and in the jCal date-time form ical.js returns. */
export const NOW_BASIC_UTC = '20261224T071613Z';
export const NOW_JCAL_UTC = '2026-12-24T07:16:13Z';

/** The fixed zone set of DR-123 A: two fixed-offset zones and one DST zone. */
export const JAKARTA = 'Asia/Jakarta';
export const UTC_ZONE = 'UTC';
export const BERLIN = 'Europe/Berlin';

/** `UserSettings.defaultSessionTimes` defaults (Phase 2 F03 / DR-122 item 3). */
export const DEFAULT_TIMES: PlanIcsSessionTimes = Object.freeze({
  quality: '05:30',
  long: '05:00',
  strength: '18:00',
});

/** Distinct per-slot times, so a slot mix-up cannot pass unnoticed. */
export const CUSTOM_TIMES: PlanIcsSessionTimes = Object.freeze({
  quality: '06:15',
  long: '05:45',
  strength: '19:30',
});

/** `00:00` / `23:59` session times (the card's time boundaries). */
export const BOUNDARY_TIMES: PlanIcsSessionTimes = Object.freeze({
  quality: '00:00',
  long: '23:59',
  strength: '23:59',
});

/** DR-122 item 11 — the constant filename. */
export const FILENAME = 'running-coach-plan.ics';

/** DR-122 item 1 — the UID host suffix. */
export const UID_DOMAIN = '@coach-app.local';

/** DR-122 item 4 — the contracted duration constants. */
export const FALLBACK_PACE_SEC_PER_KM = 420;
export const MIN_EVENT_DURATION_SECONDS = 60;
export const MAX_EVENT_DURATION_SECONDS = 28_800;
export const STRENGTH_DURATION_SECONDS = 3_600;

/** DR-122 item 5 — the contracted free-text limits. */
export const MAX_SUMMARY_LENGTH = 200;
export const MAX_DESCRIPTION_LENGTH = 1_000;

/** Shared record envelope values for every synthetic record. */
export const ENVELOPE = {
  schemaVersion: 1 as const,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
};

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** One canonical 26-character ULID from a numeric index (deterministic, unique). */
export function sid(index: number): string {
  const digits = [
    index % 32,
    Math.floor(index / 32) % 32,
    Math.floor(index / 1024) % 32,
    Math.floor(index / 32_768) % 32,
  ]
    .map((digit) => ALPHABET[digit])
    .join('');
  return `01ARZ3NDEKTSV4RRFFQ69G${digits}`;
}

/** The contracted UID for a session index. */
export function uidFor(index: number): string {
  return `${sid(index)}${UID_DOMAIN}`;
}

/** One planned session; defaults keep the fixture compact. */
export function session(
  index: number,
  overrides: Partial<PlannedSession> & Pick<PlannedSession, 'weekNo' | 'date' | 'slot' | 'kind'>,
): PlannedSession {
  return {
    id: sid(index),
    day: 'tue',
    title: `${overrides.kind} session`,
    plannedDistanceM: 0,
    targets: [],
    strengthTemplate: overrides.slot === 'strength' ? 'A' : null,
    templateSessionId: null,
    ...overrides,
  };
}

/** One plan week with the given sessions. */
export function makeWeek(
  weekNo: number,
  phase: PlanWeek['phase'],
  startDate: string,
  plannedKm: number,
  sessions: PlannedSession[],
): PlanWeek {
  return { weekNo, phase, startDate, plannedKm, isRecovery: false, sessions };
}

/** A complete `Plan` record around the given weeks. */
export function planFromWeeks(weeks: PlanWeek[], overrides: Partial<Plan> = {}): Plan {
  return {
    ...ENVELOPE,
    id: sid(90),
    templateId: 'marathon-2day-v1',
    version: 3,
    inputHash: 'fnv1a32:00000000',
    weeks,
    ...overrides,
  };
}

/**
 * The happy-path fixture the card asks for: two weeks, all three slots, six
 * sessions, two of them long runs. `2026-12-07` is a Monday, so every `day`
 * agrees with its `date`.
 */
export function makeMainPlan(): Plan {
  const weeks: PlanWeek[] = [
    makeWeek(1, 'base', '2026-12-07', 20, [
      session(0, {
        weekNo: 1,
        date: '2026-12-08',
        slot: 'quality',
        kind: 'quality',
        title: 'Threshold 5x1k',
        plannedDistanceM: 8000,
        targets: [
          { label: 'threshold', paceSecPerKm: 280 },
          { label: 'easy_slow', paceSecPerKm: 360 },
        ],
      }),
      session(1, {
        weekNo: 1,
        date: '2026-12-13',
        day: 'sun',
        slot: 'long',
        kind: 'long',
        title: 'Long run',
        plannedDistanceM: 12000,
        targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
      }),
      session(2, {
        weekNo: 1,
        date: '2026-12-12',
        day: 'sat',
        slot: 'strength',
        kind: 'strength',
        title: 'Strength A',
      }),
    ]),
    makeWeek(2, 'build', '2026-12-14', 22, [
      session(3, {
        weekNo: 2,
        date: '2026-12-15',
        slot: 'quality',
        kind: 'quality',
        title: 'Threshold cruise',
        plannedDistanceM: 9000,
        targets: [{ label: 'threshold', paceSecPerKm: 280 }],
      }),
      session(4, {
        weekNo: 2,
        date: '2026-12-20',
        day: 'sun',
        slot: 'long',
        kind: 'long',
        title: 'Long run',
        plannedDistanceM: 14000,
        targets: [
          { label: 'easy_slow', paceSecPerKm: 360 },
          { label: 'marathon', paceSecPerKm: 300 },
        ],
      }),
      session(5, {
        weekNo: 2,
        date: '2026-12-19',
        day: 'sat',
        slot: 'strength',
        kind: 'strength',
        title: 'Strength B',
        strengthTemplate: 'B',
      }),
    ]),
  ];

  return planFromWeeks(weeks);
}

/** A one-week plan (week-count boundary). */
export function makeSingleWeekPlan(): Plan {
  return planFromWeeks([
    makeWeek(1, 'base', '2026-12-07', 12, [
      session(6, {
        weekNo: 1,
        date: '2026-12-08',
        slot: 'quality',
        kind: 'quality',
        title: 'Easy 30',
        plannedDistanceM: 5000,
        targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
      }),
      session(7, {
        weekNo: 1,
        date: '2026-12-13',
        day: 'sun',
        slot: 'long',
        kind: 'long',
        title: 'Long 10',
        plannedDistanceM: 10000,
        targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
      }),
    ]),
  ]);
}

/** A `weekCount`-week plan with one session per week (the 104-week boundary). */
export function makeWeeksPlan(weekCount: number): Plan {
  const weeks: PlanWeek[] = [];
  for (let index = 0; index < weekCount; index += 1) {
    const startDate = addDays('2027-01-04', index * 7);
    weeks.push(
      makeWeek(index + 1, 'base', startDate, 10, [
        session(index + 40, {
          weekNo: index + 1,
          date: startDate,
          slot: 'quality',
          kind: 'quality',
          plannedDistanceM: 5000,
          targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
        }),
      ]),
    );
  }
  return planFromWeeks(weeks);
}

/**
 * The DST fixture: `Europe/Berlin` from winter into summer 2027, with a session
 * on the spring transition date (`2027-03-28`, 02:00 CET → 03:00 CEST). Every
 * session time sits after 03:00 local, so no wall time is ambiguous.
 */
export function makeDstPlan(): Plan {
  const weeks: PlanWeek[] = [
    makeWeek(1, 'base', '2027-01-04', 22, [
      session(11, {
        weekNo: 1,
        date: '2027-01-05',
        slot: 'quality',
        kind: 'quality',
        title: 'Threshold 4x1k',
        plannedDistanceM: 8000,
        targets: [{ label: 'threshold', paceSecPerKm: 280 }],
      }),
      session(12, {
        weekNo: 1,
        date: '2027-01-10',
        day: 'sun',
        slot: 'long',
        kind: 'long',
        title: 'Long run',
        plannedDistanceM: 14000,
        targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
      }),
      session(13, {
        weekNo: 1,
        date: '2027-01-09',
        day: 'sat',
        slot: 'strength',
        kind: 'strength',
        title: 'Strength A',
      }),
    ]),
    makeWeek(2, 'build', '2027-03-22', 24.2, [
      session(14, {
        weekNo: 2,
        date: '2027-03-27',
        day: 'sat',
        slot: 'quality',
        kind: 'quality',
        title: 'Marathon pace 6k',
        plannedDistanceM: 10000,
        targets: [{ label: 'marathon', paceSecPerKm: 300 }],
      }),
      session(15, {
        weekNo: 2,
        date: '2027-03-28',
        day: 'sun',
        slot: 'quality',
        kind: 'quality',
        title: 'Transition day easy',
        plannedDistanceM: 8000,
        targets: [{ label: 'threshold', paceSecPerKm: 280 }],
      }),
      session(16, {
        weekNo: 2,
        date: '2027-03-28',
        day: 'sun',
        slot: 'strength',
        kind: 'strength',
        title: 'Strength B',
        strengthTemplate: 'B',
      }),
    ]),
    makeWeek(3, 'peak', '2027-07-05', 30, [
      session(17, {
        weekNo: 3,
        date: '2027-07-06',
        slot: 'quality',
        kind: 'quality',
        title: 'Interval 6x800',
        plannedDistanceM: 10000,
        targets: [{ label: 'interval', paceSecPerKm: 260 }],
      }),
      session(18, {
        weekNo: 3,
        date: '2027-07-11',
        day: 'sun',
        slot: 'long',
        kind: 'long',
        title: 'Long run',
        plannedDistanceM: 18000,
        targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
      }),
    ]),
  ];

  return planFromWeeks(weeks);
}

/**
 * The duration/boundary fixture: 0 m and 200 000 m distances, 60 s/km and
 * 3 600 s/km paces, the 60 s/28 800 s clamps, the 420 s/km fallback, a null
 * pace target, a half-second rounding case and a strength session. Paired with
 * `BOUNDARY_TIMES`, it also exercises `00:00`/`23:59` starts and midnight
 * roll-over of `DTEND`.
 */
export function makeBoundaryPlan(): Plan {
  return planFromWeeks([
    makeWeek(1, 'base', '2027-02-01', 24.2, [
      session(20, {
        weekNo: 1,
        date: '2027-02-02',
        slot: 'quality',
        kind: 'quality',
        title: 'Zero distance',
        plannedDistanceM: 0,
        targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
      }),
      session(21, {
        weekNo: 1,
        date: '2027-02-07',
        day: 'sun',
        slot: 'long',
        kind: 'long',
        title: 'Maximum distance',
        plannedDistanceM: 200_000,
        targets: [{ label: 'easy_slow', paceSecPerKm: 3600 }],
      }),
      session(22, {
        weekNo: 1,
        date: '2027-02-03',
        slot: 'quality',
        kind: 'quality',
        title: 'Below the minimum',
        plannedDistanceM: 500,
        targets: [{ label: 'repetition', paceSecPerKm: 60 }],
      }),
      session(23, {
        weekNo: 1,
        date: '2027-02-04',
        slot: 'quality',
        kind: 'quality',
        title: 'Exactly the minimum',
        plannedDistanceM: 1000,
        targets: [{ label: 'repetition', paceSecPerKm: 60 }],
      }),
      session(24, {
        weekNo: 1,
        date: '2027-02-06',
        day: 'sat',
        slot: 'strength',
        kind: 'strength',
        title: 'Strength C',
        strengthTemplate: 'C',
      }),
      session(25, {
        weekNo: 1,
        date: '2027-02-05',
        slot: 'quality',
        kind: 'quality',
        title: 'No targets',
        plannedDistanceM: 10_000,
        targets: [],
      }),
      session(26, {
        weekNo: 1,
        date: '2027-02-08',
        slot: 'quality',
        kind: 'quality',
        title: 'Rounding',
        plannedDistanceM: 2750,
        targets: [{ label: 'rounding', paceSecPerKm: 333 }],
      }),
      session(27, {
        weekNo: 1,
        date: '2027-02-09',
        slot: 'long',
        kind: 'long',
        title: 'Null pace target',
        plannedDistanceM: 10_000,
        targets: [
          { label: 'none', paceSecPerKm: null },
          { label: 'easy_slow', paceSecPerKm: 360 },
        ],
      }),
    ]),
  ]);
}

/**
 * Untrusted free text: injection attempts, control characters, tabs, TEXT
 * escape characters and markup. Every value is data (AGENTS.md).
 */
export function makeHostilePlan(): Plan {
  return planFromWeeks([
    makeWeek(1, 'base', '2027-02-01', 21, [
      session(30, {
        weekNo: 1,
        date: '2027-02-02',
        slot: 'quality',
        kind: 'quality',
        title: 'Easy\r\nBEGIN:VEVENT\r\nUID:evil@coach-app.local\r\nEND:VEVENT',
        plannedDistanceM: 8000,
        targets: [{ label: 'threshold', paceSecPerKm: 280 }],
      }),
      session(31, {
        weekNo: 1,
        date: '2027-02-03',
        slot: 'quality',
        kind: 'quality',
        title: '<script>alert(1)</script>',
        plannedDistanceM: 5000,
        targets: [{ label: 'zone 2; "easy", \\ steady', paceSecPerKm: 330 }],
      }),
      session(32, {
        weekNo: 1,
        date: '2027-02-04',
        slot: 'quality',
        kind: 'quality',
        title: 'Easy\tRun\u007f',
        plannedDistanceM: 5000,
        targets: [],
      }),
      session(33, {
        weekNo: 1,
        date: '2027-02-07',
        day: 'sun',
        slot: 'long',
        kind: 'long',
        title: 'Tempo; 5x1k, "hard" \\ done',
        plannedDistanceM: 10_000,
        targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
      }),
      session(34, {
        weekNo: 1,
        date: '2027-02-05',
        slot: 'quality',
        kind: 'quality',
        title: 'Zone 2 \u2014 long, steady; easy',
        plannedDistanceM: 6000,
        targets: [{ label: 'easy_slow', paceSecPerKm: 360 }],
      }),
    ]),
  ]);
}

/** The full input for a plan, with optional overrides. */
export function inputFor(plan: Plan, overrides: Partial<PlanIcsInput> = {}): PlanIcsInput {
  return {
    plan,
    timeZone: JAKARTA,
    defaultSessionTimes: DEFAULT_TIMES,
    now: NOW,
    ...overrides,
  };
}

/** Every session of the plan, in plan order (week order, then session order). */
export function allSessions(plan: Plan): PlannedSession[] {
  return plan.weeks.flatMap((week) => week.sessions);
}

/** The number of planned sessions across every week. */
export function totalSessions(plan: Plan): number {
  return allSessions(plan).length;
}

/** The slowest non-null target pace, or `null` when no target carries a pace. */
export function slowestTargetPace(target: PlannedSession): number | null {
  const paces = target.targets
    .map((entry) => entry.paceSecPerKm)
    .filter((pace): pace is number => pace !== null);
  return paces.length === 0 ? null : Math.max(...paces);
}

/** DR-122 item 4 — the contracted event duration in whole seconds. */
export function expectedDurationSeconds(target: PlannedSession): number {
  if (target.slot === 'strength') {
    return STRENGTH_DURATION_SECONDS;
  }
  const pace = slowestTargetPace(target) ?? FALLBACK_PACE_SEC_PER_KM;
  const raw = Math.round((target.plannedDistanceM / 1000) * pace);
  return Math.min(MAX_EVENT_DURATION_SECONDS, Math.max(MIN_EVENT_DURATION_SECONDS, raw));
}

/** One local wall-clock value, `YYYY-MM-DD` plus `HH:MM:SS`. */
export interface Wall {
  readonly date: string;
  readonly time: string;
}

function pad(value: number, width: number): string {
  return String(value).padStart(width, '0');
}

/** Millisecond clock value of a wall-clock value read as UTC (no host zone involved). */
export function wallToMs(wall: Wall): number {
  const [year, month, day] = wall.date.split('-').map(Number);
  const [hour, minute, second] = wall.time.split(':').map(Number);
  return Date.UTC(year, month - 1, day, hour, minute, second);
}

/** Wall-clock arithmetic: add seconds to a local date-time, rolling the date if needed. */
export function addWallSeconds(date: string, time: string, seconds: number): Wall {
  const at = new Date(wallToMs({ date, time }) + seconds * 1000);
  return {
    date: `${at.getUTCFullYear()}-${pad(at.getUTCMonth() + 1, 2)}-${pad(at.getUTCDate(), 2)}`,
    time: `${pad(at.getUTCHours(), 2)}:${pad(at.getUTCMinutes(), 2)}:${pad(at.getUTCSeconds(), 2)}`,
  };
}

/** Calendar-day arithmetic for fixtures. */
export function addDays(date: string, days: number): string {
  return addWallSeconds(date, '00:00:00', days * 86_400).date;
}

/** The contracted `DTSTART` wall time: `session.date` plus the slot's default time. */
export function expectedStart(target: PlannedSession, times: PlanIcsSessionTimes): Wall {
  return { date: target.date, time: `${times[target.slot]}:00` };
}

/** The contracted `DTEND` wall time: `DTSTART` plus the contract duration. */
export function expectedEnd(target: PlannedSession, times: PlanIcsSessionTimes): Wall {
  const start = expectedStart(target, times);
  return addWallSeconds(start.date, start.time, expectedDurationSeconds(target));
}

/** `NOW` → the basic and jCal forms of the UTC instant ical.js reports for DTSTAMP. */
export function expectedDtstamp(now: string): { basic: string; jcal: string } {
  const at = new Date(now);
  const date = `${at.getUTCFullYear()}-${pad(at.getUTCMonth() + 1, 2)}-${pad(at.getUTCDate(), 2)}`;
  const time = `${pad(at.getUTCHours(), 2)}:${pad(at.getUTCMinutes(), 2)}:${pad(at.getUTCSeconds(), 2)}`;
  return {
    basic: `${date.split('-').join('')}T${time.split(':').join('')}Z`,
    jcal: `${date}T${time}Z`,
  };
}

/** The session's `plannedDistanceM` as kilometres with one decimal, as line 1 renders it. */
export function weekLineFor(plan: Plan, target: PlannedSession): string {
  const week = plan.weeks.find((candidate) => candidate.weekNo === target.weekNo);
  if (week === undefined) {
    throw new Error(`fixture has no week ${target.weekNo} for session ${target.id}`);
  }
  return `Week ${week.weekNo} \u00b7 ${week.phase} \u00b7 ${(target.plannedDistanceM / 1_000).toFixed(1)} km`;
}

/** One line per target in plan order: `label: m:ss/km`, or `label: no target pace` for null. */
export function targetLines(target: PlannedSession): string[] {
  return target.targets.map((entry) =>
    entry.paceSecPerKm === null
      ? `${entry.label}: no target pace`
      : `${entry.label}: ${formatPace(entry.paceSecPerKm)}/km`,
  );
}

/** Deep clone for before/after comparisons. */
export function clone<T>(value: T): T {
  return structuredClone(value);
}

/** Freeze an object graph so any mutation attempt throws (purity check). */
export function deepFreeze<T>(value: T): T {
  if (value === null || typeof value !== 'object') {
    return value;
  }
  for (const key of Object.getOwnPropertyNames(value)) {
    deepFreeze((value as unknown as Record<string, unknown>)[key]);
  }
  return Object.freeze(value);
}
