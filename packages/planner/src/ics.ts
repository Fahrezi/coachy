/**
 * Whole-plan RFC 5545 `.ics` export (F01, `COACH_APP_BUILD_PLAN_V2.md` Phase 10 option 2; DR-120 …
 * DR-122).
 *
 * `buildPlanIcs` turns one stored `Plan`, the user's IANA time zone and the `defaultSessionTimes`
 * wall-clock defaults into a self-contained iCalendar document: one `VEVENT` per planned session
 * with a stable UID derived only from the session ULID, one `VTIMEZONE` for the user's zone, two
 * `VALARM` reminders on every long run, and a `DESCRIPTION` with the week structure and target
 * paces. The builder is pure: no I/O, no clock read, no randomness, no logging, no network and no
 * ambient time zone read. Offsets come from `Intl.DateTimeFormat` plus `Date.UTC` only — no time
 * zone library and no time zone database (DR-121 A, DR-44 C).
 *
 * Every input is validated fail-closed with a `RangeError` naming the argument, never a silent
 * clamp and never a `TypeError` (REQ-F01-10). Lines are CRLF-terminated and folded at 75 octets
 * (UTF-8 safe, never splitting a code point), TEXT values are escaped per RFC 5545 §3.3.11 and all
 * free text is untrusted (control characters stripped, never emitted as markup) (REQ-F01-4,
 * REQ-F01-9). Identical inputs produce byte-identical output regardless of the host time zone or
 * the wall clock (REQ-F01-13).
 */
import { formatPace } from '@coach/shared';
import type { Plan, StrengthTemplate } from '@coach/shared';

/** Default wall-clock session times, `HH:MM` — the `UserSettings.defaultSessionTimes` shape. */
export interface PlanIcsSessionTimes {
  readonly quality: string;
  readonly long: string;
  readonly strength: string;
}

/** The one `buildPlanIcs` input (plan, zone, default times, committed instant, calendar name). */
export interface PlanIcsInput {
  readonly plan: Plan;
  readonly timeZone: string;
  readonly defaultSessionTimes: PlanIcsSessionTimes;
  readonly now: string;
  readonly calendarName?: string;
}

/** The finished document plus the stable UIDs the QA stability matrix pins. */
export interface PlanIcsResult {
  readonly content: string;
  readonly filename: string;
  readonly eventCount: number;
  readonly uids: readonly string[];
}

/** The constant export filename. */
const ICS_FILENAME = 'running-coach-plan.ics';

/** Default wall-clock duration of a run session with no target pace, seconds per kilometer. */
const FALLBACK_PACE_SEC_PER_KM = 420;

/** Fixed duration of a strength session, seconds. */
const STRENGTH_DURATION_SECONDS = 3_600;

/** Duration bounds for a run session, seconds. */
const MAX_RUN_DURATION_SECONDS = 28_800;
const MIN_EVENT_DURATION_SECONDS = 60;

/** Text truncation limits, characters (code points). */
const MAX_DESCRIPTION_LENGTH = 1_000;
const MAX_SUMMARY_LENGTH = 200;

/** The default calendar name when `calendarName` is omitted. */
const DEFAULT_CALENDAR_NAME = 'Running Coach';

/** Fixed calendar metadata (DR-122 item 2). */
const PRODID = '-//Running Coach//Plan Export 1.0//EN';
const VERSION = '2.0';
const CALSCALE = 'GREGORIAN';
const METHOD = 'PUBLISH';

/** UID suffix: the session ULID plus this constant and nothing else (DR-122 item 1). */
const UID_SUFFIX = '@coach-app.local';

/** RFC 5545 content-line framing (REQ-F01-9). */
const CRLF = '\r\n';
const MAX_LINE_OCTETS = 75;

/** The two long-run alarm triggers (REQ-F01-7). */
const LONG_RUN_ALARMS: readonly Readonly<{ trigger: string; description: string }>[] = [
  { trigger: '-PT12H', description: 'Long run in 12 hours' },
  { trigger: '-PT1H', description: 'Long run in 1 hour' },
];

/** Milliseconds in one day and one hour. */
const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const DAY_SECONDS = 86_400;
const NOON_MS = 12 * HOUR_MS;

/** The three session slots (`PlannedSession.slot`). */
type SessionSlot = 'quality' | 'long' | 'strength';

/** The strength template exercise names (build plan Appendix D, one per line). */
const STRENGTH_EXERCISES: Readonly<Record<StrengthTemplate, readonly string[]>> = {
  A: [
    'Squat or leg press',
    'Romanian deadlift',
    'Bulgarian split squat',
    'Calf raise (straight and bent knee)',
    'Plank or side plank',
  ],
  B: [
    'Step-up with knee drive',
    'Hip thrust or glute bridge',
    'Single-leg deadlift',
    'Push-up or dumbbell press',
    'Bent-over row or pull-up',
    'Dead bug or Pallof press',
  ],
  C: ['Hip mobility', 'Band walks', 'Calf raises', 'Core', 'Foam rolling'],
};

/** The three valid slots, in a fixed order. */
const SESSION_SLOTS: readonly SessionSlot[] = ['quality', 'long', 'strength'];

/** The ISO-8601 instant grammar accepted for `now` (real date/time checked separately). */
const ISO_INSTANT_PATTERN =
  /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,9})?(Z|([+-])(\d{2}):(\d{2}))$/;

/** The `HH:MM` wall-clock grammar (`00:00`–`23:59`). */
const HHMM_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

/** `YYYY-MM-DD` local date grammar. */
const LOCAL_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

/** One validated target: a label and a nullable pace in seconds per kilometer. */
interface PreparedTarget {
  readonly label: string;
  readonly paceSecPerKm: number | null;
}

/** One validated session plus its resolved phase. */
interface PreparedSession {
  readonly id: string;
  readonly weekNo: number;
  readonly date: string;
  readonly slot: SessionSlot;
  readonly title: string;
  readonly plannedDistanceM: number;
  readonly targets: readonly PreparedTarget[];
  readonly strengthTemplate: StrengthTemplate | null;
  readonly phase: string;
}

/** A validated `Intl.DateTimeFormat` bound to the caller's IANA zone. */
interface TimeZoneContext {
  readonly timeZone: string;
  readonly formatter: Intl.DateTimeFormat;
}

/** One offset reading for an instant: seconds east of UTC plus the short zone name. */
interface ZoneReading {
  readonly offsetSeconds: number;
  readonly name: string;
}

/** One observed time zone transition inside the plan date range. */
interface Transition {
  readonly ms: number;
  readonly localWallMs: number;
  readonly fromOffset: number;
  readonly toOffset: number;
}

/** One `STANDARD`/`DAYLIGHT` observance of the single `VTIMEZONE`. */
interface Observance {
  readonly kind: 'STANDARD' | 'DAYLIGHT';
  readonly offset: number;
  readonly otherOffset: number;
  readonly dtstart: string;
  readonly name: string;
  readonly rrule?: string;
}

/** Calendar-date components. */
interface DateParts {
  readonly year: number;
  readonly month: number;
  readonly day: number;
}

/** Wall-clock date-time components. */
interface DateTimeParts extends DateParts {
  readonly hour: number;
  readonly minute: number;
  readonly second: number;
}

/**
 * Builds the complete RFC 5545 calendar for `input.plan`.
 *
 * @throws {RangeError} naming the offending argument for an unknown `timeZone`, a malformed
 *   `defaultSessionTimes` value, an invalid `now`, empty `plan.weeks` or a zero-session week, an
 *   absent or empty phase for a session's `weekNo`, duplicate session ids, a non-finite or
 *   negative `plannedDistanceM`, or a non-finite or non-positive target pace (REQ-F01-10).
 */
export function buildPlanIcs(input: PlanIcsInput): PlanIcsResult {
  const source: unknown = input;
  if (typeof source !== 'object' || source === null) {
    throw new RangeError('Expected input to be a PlanIcsInput object');
  }
  const record = source as Record<string, unknown>;

  const timeZone = createTimeZoneContext(record.timeZone);
  const sessionTimes = validateSessionTimes(record.defaultSessionTimes);
  const dtstamp = formatDtstamp(record.now);
  const calendarName = validateCalendarName(record.calendarName);
  const prepared = validatePlan(record.plan);
  const sessions = prepared.sessions;
  const version = prepared.version;

  const firstDate = minDate(sessions, true);
  const lastDate = minDate(sessions, false);

  const logicalLines: string[] = [
    'BEGIN:VCALENDAR',
    `PRODID:${PRODID}`,
    `VERSION:${VERSION}`,
    `CALSCALE:${CALSCALE}`,
    `METHOD:${METHOD}`,
    `X-WR-CALNAME:${escapeText(sanitizeText(calendarName))}`,
    `X-WR-TIMEZONE:${timeZone.timeZone}`,
  ];

  const vtimezone = buildVTimezone(timeZone, firstDate, lastDate);
  logicalLines.push(...vtimezone);

  const uids: string[] = [];
  for (const session of sessions) {
    const uid = `${session.id}${UID_SUFFIX}`;
    uids.push(uid);
    logicalLines.push(...buildEvent(session, uid, timeZone, sessionTimes, dtstamp, version));
  }

  logicalLines.push('END:VCALENDAR');

  const content = renderDocument(logicalLines);

  return {
    content,
    filename: ICS_FILENAME,
    eventCount: uids.length,
    uids,
  };
}

/* ---------------------------------------------------------------------------------------------
 * Input validation (REQ-F01-10)
 * ------------------------------------------------------------------------------------------- */

/**
 * Validates `defaultSessionTimes` and returns a typed copy. Every slot is checked even when the
 * plan happens to have no session of that slot.
 */
function validateSessionTimes(value: unknown): PlanIcsSessionTimes {
  if (typeof value !== 'object' || value === null) {
    throw new RangeError(
      'Expected defaultSessionTimes to be an object with quality, long and strength HH:MM values',
    );
  }
  const record = value as Record<string, unknown>;
  const times: Record<SessionSlot, string> = { quality: '', long: '', strength: '' };

  for (const slot of SESSION_SLOTS) {
    const raw = record[slot];
    if (typeof raw !== 'string' || !HHMM_PATTERN.test(raw)) {
      throw new RangeError(
        `Expected defaultSessionTimes.${slot} to be a 24-hour HH:MM time between 00:00 and 23:59`,
      );
    }
    times[slot] = raw;
  }

  return { quality: times.quality, long: times.long, strength: times.strength };
}

/** Validates the optional calendar name; absent means the default, any non-string fails closed. */
function validateCalendarName(value: unknown): string {
  if (value === undefined) {
    return DEFAULT_CALENDAR_NAME;
  }
  if (typeof value !== 'string') {
    throw new RangeError('Expected calendarName to be a string when provided');
  }
  return value;
}

/** Builds and validates the `Intl.DateTimeFormat` used for every offset and zone-name reading. */
function createTimeZoneContext(value: unknown): TimeZoneContext {
  if (
    typeof value !== 'string' ||
    value.length === 0 ||
    value.trim() !== value ||
    /[\r\n]/.test(value)
  ) {
    throw new RangeError('Expected timeZone to be a non-empty IANA time zone name');
  }

  try {
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: value,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      timeZoneName: 'short',
    });
    return { timeZone: value, formatter };
  } catch {
    throw new RangeError(
      'Expected timeZone to be an IANA time zone name accepted by Intl.DateTimeFormat',
    );
  }
}

interface PreparedPlan {
  readonly version: number;
  readonly sessions: readonly PreparedSession[];
}

/** Validates the plan shape, every session, phase presence and session-id uniqueness. */
function validatePlan(value: unknown): PreparedPlan {
  if (typeof value !== 'object' || value === null) {
    throw new RangeError('Expected plan to be a Plan object');
  }
  const plan = value as Record<string, unknown>;

  const versionValue = plan.version;
  if (
    typeof versionValue !== 'number' ||
    !Number.isFinite(versionValue) ||
    !Number.isSafeInteger(versionValue) ||
    versionValue < 0
  ) {
    throw new RangeError('Expected plan.version to be a non-negative safe integer');
  }

  const weeksValue = plan.weeks;
  if (!Array.isArray(weeksValue) || weeksValue.length === 0) {
    throw new RangeError('Expected plan.weeks to be a non-empty array of plan weeks');
  }

  const phaseByWeekNo = new Map<number, string>();
  const weekEntries: Readonly<{ weekNo: number; sessions: readonly unknown[] }>[] = [];

  for (const weekValue of weeksValue) {
    if (typeof weekValue !== 'object' || weekValue === null) {
      throw new RangeError('Expected plan.weeks entries to be plan week objects');
    }
    const week = weekValue as Record<string, unknown>;

    const weekNo = week.weekNo;
    if (typeof weekNo !== 'number' || !Number.isSafeInteger(weekNo) || weekNo < 1) {
      throw new RangeError('Expected plan.weeks[].weekNo to be a positive integer');
    }

    const phase = week.phase;
    if (typeof phase !== 'string' || phase.trim().length === 0) {
      throw new RangeError(
        `Expected plan.weeks phase for weekNo ${weekNo} to be a non-empty string`,
      );
    }
    if (!phaseByWeekNo.has(weekNo)) {
      phaseByWeekNo.set(weekNo, phase);
    }

    const sessionsValue = week.sessions;
    if (!Array.isArray(sessionsValue) || sessionsValue.length === 0) {
      throw new RangeError(
        `Expected plan.weeks[].sessions for weekNo ${weekNo} to be a non-empty array`,
      );
    }

    weekEntries.push({ weekNo, sessions: sessionsValue });
  }

  const seenIds = new Set<string>();
  const sessions: PreparedSession[] = [];

  for (const entry of weekEntries) {
    for (const sessionValue of entry.sessions) {
      sessions.push(prepareSession(sessionValue, phaseByWeekNo, seenIds));
    }
  }

  return { version: versionValue, sessions };
}

/** Validates one session and resolves its phase from its `weekNo`. */
function prepareSession(
  value: unknown,
  phaseByWeekNo: ReadonlyMap<number, string>,
  seenIds: Set<string>,
): PreparedSession {
  if (typeof value !== 'object' || value === null) {
    throw new RangeError('Expected plan.weeks[].sessions entries to be session objects');
  }
  const session = value as Record<string, unknown>;

  const id = session.id;
  if (typeof id !== 'string' || id.length === 0) {
    throw new RangeError('Expected plan.weeks[].sessions[].id to be a non-empty string');
  }
  if (seenIds.has(id)) {
    throw new RangeError(
      'Expected plan.weeks session ids to be unique; duplicate session id found for UID',
    );
  }
  seenIds.add(id);

  const weekNo = session.weekNo;
  if (typeof weekNo !== 'number' || !Number.isSafeInteger(weekNo) || weekNo < 1) {
    throw new RangeError('Expected plan.weeks[].sessions[].weekNo to be a positive integer');
  }
  const phase = phaseByWeekNo.get(weekNo);
  if (phase === undefined) {
    throw new RangeError(`Expected plan.weeks to carry a phase entry for session weekNo ${weekNo}`);
  }

  const date = session.date;
  if (typeof date !== 'string' || parseDateParts(date) === null) {
    throw new RangeError(
      'Expected plan.weeks[].sessions[].date to be a real calendar date YYYY-MM-DD',
    );
  }

  const slot = session.slot;
  if (slot !== 'quality' && slot !== 'long' && slot !== 'strength') {
    throw new RangeError('Expected plan.weeks[].sessions[].slot to be quality, long or strength');
  }

  const title = session.title;
  if (typeof title !== 'string') {
    throw new RangeError('Expected plan.weeks[].sessions[].title to be a string');
  }

  const plannedDistanceM = session.plannedDistanceM;
  if (
    typeof plannedDistanceM !== 'number' ||
    !Number.isFinite(plannedDistanceM) ||
    plannedDistanceM < 0
  ) {
    throw new RangeError(
      'Expected plan.weeks[].sessions[].plannedDistanceM to be a finite non-negative number',
    );
  }

  const targetsValue = session.targets;
  if (!Array.isArray(targetsValue)) {
    throw new RangeError('Expected plan.weeks[].sessions[].targets to be an array');
  }
  const targets = targetsValue.map((targetValue) => prepareTarget(targetValue));

  let strengthTemplate: StrengthTemplate | null = null;
  if (slot === 'strength') {
    const templateValue = session.strengthTemplate;
    if (templateValue !== 'A' && templateValue !== 'B' && templateValue !== 'C') {
      throw new RangeError(
        'Expected plan.weeks[].sessions[].strengthTemplate to be A, B or C for a strength session',
      );
    }
    strengthTemplate = templateValue;
  }

  return {
    id,
    weekNo,
    date,
    slot,
    title,
    plannedDistanceM,
    targets,
    strengthTemplate,
    phase,
  };
}

/** Validates one target's label and nullable pace. */
function prepareTarget(value: unknown): PreparedTarget {
  if (typeof value !== 'object' || value === null) {
    throw new RangeError('Expected plan.weeks[].sessions[].targets entries to be objects');
  }
  const target = value as Record<string, unknown>;

  const label = target.label;
  if (typeof label !== 'string') {
    throw new RangeError('Expected plan.weeks[].sessions[].targets[].label to be a string');
  }

  const paceValue = target.paceSecPerKm;
  if (paceValue === null) {
    return { label, paceSecPerKm: null };
  }
  if (typeof paceValue !== 'number' || !Number.isFinite(paceValue) || paceValue <= 0) {
    throw new RangeError(
      'Expected plan.weeks[].sessions[].targets[].paceSecPerKm to be null or a finite number greater than 0',
    );
  }

  return { label, paceSecPerKm: paceValue };
}

/** Validates `now` and formats it as the UTC `DTSTAMP` (`YYYYMMDDTHHMMSSZ`). */
function formatDtstamp(value: unknown): string {
  if (typeof value !== 'string') {
    throw new RangeError('Expected now to be an ISO-8601 instant string');
  }
  const match = ISO_INSTANT_PATTERN.exec(value);
  if (match === null) {
    throw new RangeError('Expected now to be an ISO-8601 instant string with a Z or ±HH:MM offset');
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);
  const second = Number(match[6]);

  if (!isRealCalendarDate(year, month, day) || hour > 23 || minute > 59 || second > 59) {
    throw new RangeError('Expected now to carry a real calendar date and time of day');
  }

  let offsetMinutes = 0;
  if (match[7] !== 'Z') {
    const offsetHour = Number(match[9]);
    const offsetMinute = Number(match[10]);
    if (offsetHour > 23 || offsetMinute > 59) {
      throw new RangeError('Expected now to carry a valid ±HH:MM offset');
    }
    const magnitude = offsetHour * 60 + offsetMinute;
    offsetMinutes = match[8] === '-' ? -magnitude : magnitude;
  }

  const localSeconds =
    daysFromCivil(year, month, day) * DAY_SECONDS + hour * 3_600 + minute * 60 + second;
  const utcSeconds = localSeconds - offsetMinutes * 60;

  return `${formatCompactDateTime(utcSeconds * 1_000)}Z`;
}

/* ---------------------------------------------------------------------------------------------
 * VTIMEZONE (REQ-F01-8)
 * ------------------------------------------------------------------------------------------- */

/** Builds the single `VTIMEZONE` component for the plan window `[firstDate, lastDate]`. */
function buildVTimezone(
  context: TimeZoneContext,
  firstDate: string,
  lastDate: string,
): readonly string[] {
  const firstParts = parseDateParts(firstDate);
  const lastParts = parseDateParts(lastDate);
  if (firstParts === null || lastParts === null) {
    // Every session date was validated before this call, so this is unreachable.
    throw new RangeError('Expected plan.weeks session dates to be valid local dates');
  }

  const firstDay = daysFromCivil(firstParts.year, firstParts.month, firstParts.day);
  const lastDay = daysFromCivil(lastParts.year, lastParts.month, lastParts.day);
  const transitions = findTransitions(context, firstDay, lastDay);

  const windowProbeMs = firstDay * DAY_MS + NOON_MS;
  const windowReading = readZone(context, windowProbeMs);

  const lines: string[] = ['BEGIN:VTIMEZONE', `TZID:${context.timeZone}`];

  if (transitions.length === 0) {
    const offset = windowReading.offsetSeconds;
    const observance: Observance = {
      kind: 'STANDARD',
      offset,
      otherOffset: offset,
      dtstart: `${compactDate(firstDate)}T000000`,
      name: windowReading.name,
    };
    appendObservance(lines, observance);
    lines.push('END:VTIMEZONE');
    return lines;
  }

  const namesByOffset = new Map<number, string>();
  namesByOffset.set(windowReading.offsetSeconds, windowReading.name);
  for (const transition of transitions) {
    if (!namesByOffset.has(transition.fromOffset)) {
      namesByOffset.set(transition.fromOffset, readZone(context, transition.ms - HOUR_MS).name);
    }
    if (!namesByOffset.has(transition.toOffset)) {
      namesByOffset.set(transition.toOffset, readZone(context, transition.ms + HOUR_MS).name);
    }
  }

  const offsets = new Set<number>();
  offsets.add(windowReading.offsetSeconds);
  for (const transition of transitions) {
    offsets.add(transition.fromOffset);
    offsets.add(transition.toOffset);
  }
  const standardOffset = Math.min(...offsets);
  const daylightOffset = Math.max(...offsets);

  const nameOf = (offset: number): string => namesByOffset.get(offset) ?? context.timeZone;

  const observances: Observance[] = [];
  if (standardOffset !== daylightOffset) {
    if (transitions.length === 1) {
      const transition = transitions[0];
      const initialOffset = transition.fromOffset;
      for (const offset of [standardOffset, daylightOffset]) {
        const isInitial = offset === initialOffset;
        observances.push({
          kind: offset === standardOffset ? 'STANDARD' : 'DAYLIGHT',
          offset,
          otherOffset: offset === standardOffset ? daylightOffset : standardOffset,
          dtstart: isInitial
            ? `${compactDate(firstDate)}T000000`
            : formatCompactDateTime(transition.localWallMs),
          name: nameOf(offset),
        });
      }
    } else {
      for (const offset of [standardOffset, daylightOffset]) {
        const kind = offset === standardOffset ? 'STANDARD' : 'DAYLIGHT';
        const into = transitions.find((transition) => transition.toOffset === offset);
        if (into === undefined) {
          continue;
        }
        const rule = yearlyRuleFor(into.localWallMs);
        const observable = dateOfOrdinalWeekday(
          RULE_BASE_YEAR,
          rule.month,
          rule.weekdayIndex,
          rule.occurrence,
        );
        const dtstart =
          `${String(RULE_BASE_YEAR).padStart(4, '0')}${pad2(rule.month)}${pad2(observable)}` +
          `T${pad2(rule.hour)}${pad2(rule.minute)}${pad2(rule.second)}`;
        observances.push({
          kind,
          offset,
          otherOffset: offset === standardOffset ? daylightOffset : standardOffset,
          dtstart,
          name: nameOf(offset),
          rrule: `FREQ=YEARLY;BYMONTH=${rule.month};BYDAY=${rule.occurrence}${rule.weekdayCode}`,
        });
      }
    }
  }

  if (observances.length === 0) {
    const offset = windowReading.offsetSeconds;
    observances.push({
      kind: 'STANDARD',
      offset,
      otherOffset: offset,
      dtstart: `${compactDate(firstDate)}T000000`,
      name: windowReading.name,
    });
  }

  observances.sort((left, right) => observanceOrder(left.kind) - observanceOrder(right.kind));
  for (const observance of observances) {
    appendObservance(lines, observance);
  }

  lines.push('END:VTIMEZONE');
  return lines;
}

/** `STANDARD` before `DAYLIGHT`, deterministically. */
function observanceOrder(kind: Observance['kind']): number {
  return kind === 'STANDARD' ? 0 : 1;
}

/** Emits one observance component with the four required properties plus its optional rule. */
function appendObservance(lines: string[], observance: Observance): void {
  lines.push(`BEGIN:${observance.kind}`);
  lines.push(`DTSTART:${observance.dtstart}`);
  lines.push(`TZOFFSETFROM:${formatOffset(observance.otherOffset)}`);
  lines.push(`TZOFFSETTO:${formatOffset(observance.offset)}`);
  lines.push(`TZNAME:${escapeText(sanitizeText(observance.name))}`);
  if (observance.rrule !== undefined) {
    lines.push(`RRULE:${observance.rrule}`);
  }
  lines.push(`END:${observance.kind}`);
}

/** A yearly recurring transition rule derived from one observed transition. */
interface YearlyRule {
  readonly month: number;
  readonly weekdayIndex: number;
  readonly occurrence: number;
  readonly weekdayCode: string;
  readonly hour: number;
  readonly minute: number;
  readonly second: number;
}

/** Earliest year used for recurring-rule `DTSTART` anchors (deterministic, before any plan). */
const RULE_BASE_YEAR = 2_000;

/** Weekday suffixes for `BYDAY`, indexed by Sunday = 0. */
const WEEKDAY_CODES: readonly string[] = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];

/** Derives a `FREQ=YEARLY;BYMONTH=n;BYDAY=<ord><day>` rule from one transition. */
function yearlyRuleFor(localWallMs: number): YearlyRule {
  const parts = partsFromMs(localWallMs);
  const epochDay = Math.floor(localWallMs / DAY_MS);
  const weekdayIndex = weekdayIndexFromEpochDay(epochDay);
  const lastOfMonth = isLastWeekdayOfMonth(parts.year, parts.month, parts.day)
    ? -1
    : Math.ceil(parts.day / 7);

  return {
    month: parts.month,
    weekdayIndex,
    occurrence: lastOfMonth,
    weekdayCode: WEEKDAY_CODES[weekdayIndex],
    hour: parts.hour,
    minute: parts.minute,
    second: parts.second,
  };
}

/** Whether `day` falls in the last seven days of its month (so the ordinal is "last"). */
function isLastWeekdayOfMonth(year: number, month: number, day: number): boolean {
  return day + 7 > daysInMonth(year, month);
}

/** Day of month of the `occurrence`-th weekday (or the last, when negative) of a month. */
function dateOfOrdinalWeekday(
  year: number,
  month: number,
  weekdayIndex: number,
  occurrence: number,
): number {
  const totalDays = daysInMonth(year, month);
  if (occurrence < 0) {
    const lastWeekday = weekdayIndexFromEpochDay(daysFromCivil(year, month, totalDays));
    const offset = (lastWeekday - weekdayIndex + 7) % 7;
    return totalDays - offset;
  }

  const firstWeekday = weekdayIndexFromEpochDay(daysFromCivil(year, month, 1));
  const firstDate = 1 + ((weekdayIndex - firstWeekday + 7) % 7);
  return firstDate + (occurrence - 1) * 7;
}

/** Sunday = 0 … Saturday = 6 for an epoch day (1970-01-01 was a Thursday). */
function weekdayIndexFromEpochDay(epochDay: number): number {
  return ((epochDay % 7) + 7 + 4) % 7;
}

/** Reads the zone offset and short name for one aligned UTC instant. */
function readZone(context: TimeZoneContext, epochMs: number): ZoneReading {
  const alignedMs = Math.floor(epochMs / 1_000) * 1_000;
  const parts = context.formatter.formatToParts(alignedMs);

  let year = Number.NaN;
  let month = Number.NaN;
  let day = Number.NaN;
  let hour = Number.NaN;
  let minute = Number.NaN;
  let second = Number.NaN;
  let name = '';

  for (const part of parts) {
    switch (part.type) {
      case 'year':
        year = Number(part.value);
        break;
      case 'month':
        month = Number(part.value);
        break;
      case 'day':
        day = Number(part.value);
        break;
      case 'hour':
        hour = Number(part.value);
        break;
      case 'minute':
        minute = Number(part.value);
        break;
      case 'second':
        second = Number(part.value);
        break;
      case 'timeZoneName':
        name = part.value;
        break;
      default:
        break;
    }
  }

  if (
    !Number.isFinite(year) ||
    !Number.isFinite(month) ||
    !Number.isFinite(day) ||
    !Number.isFinite(hour) ||
    !Number.isFinite(minute) ||
    !Number.isFinite(second)
  ) {
    throw new RangeError(
      'Expected timeZone to produce a complete local date and time from Intl.DateTimeFormat',
    );
  }

  const localAsUtc = Date.UTC(year, month - 1, day, hour, minute, second);
  const offsetSeconds = Math.round((localAsUtc - alignedMs) / 1_000);

  return {
    offsetSeconds,
    name: name.length > 0 ? name : context.timeZone,
  };
}

/** Finds every offset transition whose local date lies inside `[firstDay, lastDay]`. */
function findTransitions(
  context: TimeZoneContext,
  firstDay: number,
  lastDay: number,
): readonly Transition[] {
  const transitions: Transition[] = [];

  let previousMs = (firstDay - 2) * DAY_MS + NOON_MS;
  let previous = readZone(context, previousMs);

  for (let day = firstDay - 1; day <= lastDay + 2; day += 1) {
    const ms = day * DAY_MS + NOON_MS;
    const current = readZone(context, ms);

    if (current.offsetSeconds !== previous.offsetSeconds) {
      const transitionMs = locateTransition(context, previousMs, ms, previous.offsetSeconds);
      const localWallMs = transitionMs + previous.offsetSeconds * 1_000;
      const localDay = Math.floor(localWallMs / DAY_MS);

      if (localDay >= firstDay && localDay <= lastDay) {
        transitions.push({
          ms: transitionMs,
          localWallMs,
          fromOffset: previous.offsetSeconds,
          toOffset: current.offsetSeconds,
        });
      }
    }

    previousMs = ms;
    previous = current;
  }

  return transitions;
}

/** Binary-searches the first whole second between `lowMs` and `highMs` with the new offset. */
function locateTransition(
  context: TimeZoneContext,
  lowMs: number,
  highMs: number,
  beforeOffset: number,
): number {
  let low = Math.floor(lowMs / 1_000);
  let high = Math.floor(highMs / 1_000);

  while (high - low > 1) {
    const middle = Math.floor((low + high) / 2);
    const reading = readZone(context, middle * 1_000);
    if (reading.offsetSeconds === beforeOffset) {
      low = middle;
    } else {
      high = middle;
    }
  }

  return high * 1_000;
}

/** Formats seconds east of UTC as `±HHMM`, appending `SS` only when non-zero. */
function formatOffset(offsetSeconds: number): string {
  const sign = offsetSeconds < 0 ? '-' : '+';
  const absolute = Math.abs(offsetSeconds);
  const hours = Math.floor(absolute / 3_600);
  const minutes = Math.floor((absolute % 3_600) / 60);
  const seconds = absolute % 60;

  return `${sign}${pad2(hours)}${pad2(minutes)}${seconds === 0 ? '' : pad2(seconds)}`;
}

/* ---------------------------------------------------------------------------------------------
 * Events (REQ-F01-2 … REQ-F01-7)
 * ------------------------------------------------------------------------------------------- */

/** Builds one `VEVENT` plus its optional two `VALARM`s. */
function buildEvent(
  session: PreparedSession,
  uid: string,
  timeZone: TimeZoneContext,
  sessionTimes: PlanIcsSessionTimes,
  dtstamp: string,
  version: number,
): readonly string[] {
  const durationSeconds = eventDurationSeconds(session);
  const start = startWallDateTime(session, sessionTimes);
  const end = formatCompactDateTime(start.epochMs + durationSeconds * 1_000);

  const lines: string[] = [
    'BEGIN:VEVENT',
    `UID:${uid}`,
    `DTSTAMP:${dtstamp}`,
    `DTSTART;TZID=${timeZone.timeZone}:${start.compact}`,
    `DTEND;TZID=${timeZone.timeZone}:${end}`,
    `SUMMARY:${escapeText(truncateText(sanitizeText(session.title), MAX_SUMMARY_LENGTH))}`,
    `DESCRIPTION:${escapeText(truncateText(buildDescription(session), MAX_DESCRIPTION_LENGTH))}`,
    `SEQUENCE:${String(version)}`,
  ];

  if (session.slot === 'long') {
    for (const alarm of LONG_RUN_ALARMS) {
      lines.push(
        'BEGIN:VALARM',
        'ACTION:DISPLAY',
        `DESCRIPTION:${alarm.description}`,
        `TRIGGER:${alarm.trigger}`,
        'END:VALARM',
      );
    }
  }

  lines.push('END:VEVENT');
  return lines;
}

/** The session's `DTSTART` wall-clock string and its epoch-ms value (treated as wall time). */
interface StartWall {
  readonly compact: string;
  readonly epochMs: number;
}

/** Resolves `session.date` plus `defaultSessionTimes[slot]` into wall-time components. */
function startWallDateTime(session: PreparedSession, sessionTimes: PlanIcsSessionTimes): StartWall {
  const dateParts = parseDateParts(session.date);
  if (dateParts === null) {
    // Session dates are validated before this call; unreachable.
    throw new RangeError('Expected plan.weeks[].sessions[].date to be a real calendar date');
  }
  const time = sessionTimes[session.slot];
  const hour = Number(time.slice(0, 2));
  const minute = Number(time.slice(3, 5));
  const epochMs = Date.UTC(dateParts.year, dateParts.month - 1, dateParts.day, hour, minute, 0);

  return {
    compact: `${compactDate(session.date)}T${time.replace(':', '')}00`,
    epochMs,
  };
}

/** The contract duration: strength 3 600 s; a run from the slowest non-null pace or 420 s/km. */
function eventDurationSeconds(session: PreparedSession): number {
  if (session.slot === 'strength') {
    return STRENGTH_DURATION_SECONDS;
  }

  let slowestPace: number | null = null;
  for (const target of session.targets) {
    if (target.paceSecPerKm === null) {
      continue;
    }
    if (slowestPace === null || target.paceSecPerKm > slowestPace) {
      slowestPace = target.paceSecPerKm;
    }
  }

  const pace = slowestPace ?? FALLBACK_PACE_SEC_PER_KM;
  const rawSeconds = (session.plannedDistanceM / 1_000) * pace;
  const rounded = Math.round(rawSeconds);
  const duration = Number.isFinite(rounded) ? rounded : MAX_RUN_DURATION_SECONDS;

  return Math.min(MAX_RUN_DURATION_SECONDS, Math.max(MIN_EVENT_DURATION_SECONDS, duration));
}

/** Builds the unescaped `DESCRIPTION` value: week line, target lines, strength block. */
function buildDescription(session: PreparedSession): string {
  const lines: string[] = [
    `Week ${String(session.weekNo)} · ${sanitizeText(session.phase)} · ${(
      session.plannedDistanceM / 1_000
    ).toFixed(1)} km`,
  ];

  for (const target of session.targets) {
    const label = sanitizeText(target.label);
    const pace =
      target.paceSecPerKm === null ? 'no target pace' : `${formatPace(target.paceSecPerKm)}/km`;
    lines.push(`${label}: ${pace}`);
  }

  if (session.slot === 'strength' && session.strengthTemplate !== null) {
    lines.push(`Strength ${session.strengthTemplate}`);
    for (const exercise of STRENGTH_EXERCISES[session.strengthTemplate]) {
      lines.push(sanitizeText(exercise));
    }
  }

  return lines.join('\n');
}

/* ---------------------------------------------------------------------------------------------
 * Text escaping, truncation and folding (REQ-F01-4, REQ-F01-9)
 * ------------------------------------------------------------------------------------------- */

/** Strips tabs, C0 controls, DEL and C1 controls from untrusted text. */
function sanitizeText(value: string): string {
  let cleaned = '';

  for (const character of value) {
    const code = character.codePointAt(0);
    if (code === undefined) {
      continue;
    }
    if (code <= 0x1f || code === 0x7f || (code >= 0x80 && code <= 0x9f)) {
      continue;
    }
    cleaned += character;
  }

  return cleaned;
}

/** Escapes a TEXT value per RFC 5545 §3.3.11. */
function escapeText(value: string): string {
  return value
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n');
}

/** Truncates to at most `max` characters without splitting a surrogate pair. */
function truncateText(value: string, max: number): string {
  const codePoints = Array.from(value);
  if (codePoints.length <= max) {
    return value;
  }
  return codePoints.slice(0, max).join('');
}

/** UTF-8 octet length of one code point. */
function utf8Octets(character: string): number {
  const code = character.codePointAt(0);
  if (code === undefined) {
    return 0;
  }
  if (code <= 0x7f) {
    return 1;
  }
  if (code <= 0x7ff) {
    return 2;
  }
  if (code <= 0xffff) {
    return 3;
  }
  return 4;
}

/** Folds one logical content line at 75 octets with a single leading space on continuations. */
function foldContentLine(line: string): readonly string[] {
  const physical: string[] = [];
  let current = '';
  let currentOctets = 0;

  for (const character of line) {
    const octets = utf8Octets(character);
    if (current.length > 0 && currentOctets + octets > MAX_LINE_OCTETS) {
      physical.push(current);
      current = ` ${character}`;
      currentOctets = 1 + octets;
      continue;
    }
    current += character;
    currentOctets += octets;
  }

  physical.push(current);
  return physical;
}

/** Folds every logical line, joins them with CRLF and terminates the file with CRLF. */
function renderDocument(logicalLines: readonly string[]): string {
  const physical: string[] = [];
  for (const line of logicalLines) {
    physical.push(...foldContentLine(line));
  }
  return `${physical.join(CRLF)}${CRLF}`;
}

/* ---------------------------------------------------------------------------------------------
 * Calendar-date helpers (pure integer arithmetic, no wall-clock construction)
 * ------------------------------------------------------------------------------------------- */

/** Parses `YYYY-MM-DD` into components, or `null` when it is not a real calendar date. */
function parseDateParts(value: string): DateParts | null {
  const match = LOCAL_DATE_PATTERN.exec(value);
  if (match === null) {
    return null;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (!isRealCalendarDate(year, month, day)) {
    return null;
  }
  return { year, month, day };
}

/** Whether the components form a real proleptic Gregorian date. */
function isRealCalendarDate(year: number, month: number, day: number): boolean {
  if (month < 1 || month > 12 || day < 1) {
    return false;
  }
  return day <= daysInMonth(year, month);
}

/** Days in a Gregorian month. */
function daysInMonth(year: number, month: number): number {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }
  if (month === 4 || month === 6 || month === 9 || month === 11) {
    return 30;
  }
  return 31;
}

/** Proleptic Gregorian leap-year rule. */
function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** Days since 1970-01-01 for a civil date (Howard Hinnant's algorithm). */
function daysFromCivil(year: number, month: number, day: number): number {
  const shiftedYear = month <= 2 ? year - 1 : year;
  const era = Math.floor(shiftedYear / 400);
  const yearOfEra = shiftedYear - era * 400;
  const dayOfYear = Math.floor((153 * (month + (month > 2 ? -3 : 9)) + 2) / 5) + day - 1;
  const dayOfEra =
    yearOfEra * 365 + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100) + dayOfYear;
  return era * 146_097 + dayOfEra - 719_468;
}

/** Civil date components for an epoch day (Howard Hinnant's algorithm). */
function civilFromDays(epochDay: number): DateParts {
  const shifted = epochDay + 719_468;
  const era = Math.floor(shifted / 146_097);
  const dayOfEra = shifted - era * 146_097;
  const yearOfEra = Math.floor(
    (dayOfEra -
      Math.floor(dayOfEra / 1_460) +
      Math.floor(dayOfEra / 36_524) -
      Math.floor(dayOfEra / 146_096)) /
      365,
  );
  const year = yearOfEra + era * 400;
  const dayOfYear =
    dayOfEra - (365 * yearOfEra + Math.floor(yearOfEra / 4) - Math.floor(yearOfEra / 100));
  const monthPrime = Math.floor((5 * dayOfYear + 2) / 153);
  const day = dayOfYear - Math.floor((153 * monthPrime + 2) / 5) + 1;
  const month = monthPrime + (monthPrime < 10 ? 3 : -9);

  return {
    year: month <= 2 ? year + 1 : year,
    month,
    day,
  };
}

/** Components for an epoch-millisecond value interpreted as UTC. */
function partsFromMs(epochMs: number): DateTimeParts {
  const totalSeconds = Math.floor(epochMs / 1_000);
  const epochDay = Math.floor(totalSeconds / DAY_SECONDS);
  const secondOfDay = totalSeconds - epochDay * DAY_SECONDS;
  const date = civilFromDays(epochDay);

  return {
    year: date.year,
    month: date.month,
    day: date.day,
    hour: Math.floor(secondOfDay / 3_600),
    minute: Math.floor((secondOfDay % 3_600) / 60),
    second: secondOfDay % 60,
  };
}

/** Formats epoch milliseconds as `YYYYMMDDTHHMMSS` in UTC components. */
function formatCompactDateTime(epochMs: number): string {
  const parts = partsFromMs(epochMs);

  return (
    `${String(parts.year).padStart(4, '0')}${pad2(parts.month)}${pad2(parts.day)}` +
    `T${pad2(parts.hour)}${pad2(parts.minute)}${pad2(parts.second)}`
  );
}

/** Formats a validated `YYYY-MM-DD` as `YYYYMMDD`. */
function compactDate(value: string): string {
  return value.replace(/-/g, '');
}

/** Pads a number to two digits. */
function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** The lexicographically first (or last) session date; validated, so ordering is chronological. */
function minDate(sessions: readonly PreparedSession[], first: boolean): string {
  let selected = sessions[0]?.date ?? '';
  for (const session of sessions) {
    if (first ? session.date < selected : session.date > selected) {
      selected = session.date;
    }
  }
  return selected;
}
