import { useState, type FormEvent, type ReactElement } from 'react';

import { useImportServices } from './services';
import { activityDraftSchema, type ActivityDraft, type ActivityDraftIssue } from './types';

/**
 * The manual entry form (REQ-F04-1, REQ-F04-3): a run typed in instead of uploaded.
 *
 * It exposes exactly the fields the build plan's Phase 7 prompt names — local date and time,
 * distance, duration, average heart rate, RPE 1-10, the pain flag and a note — and hands a
 * validated `ActivityDraft` to the route, which owns the save path (`saveActivityDraft`). The
 * form itself never touches storage, the clock or the network.
 *
 * Values are wall-clock in the injected IANA zone (DR-75 item 6): the `datetime-local` value is
 * interpreted in `timeZone`, so a wrong `localDate` cannot be produced by the host machine's zone.
 * Every invalid field blocks save and names itself; a note longer than 200 characters is
 * **rejected**, never silently shortened (fail closed).
 *
 * Backfill is deliberately unbounded below (REQ-F04-3): a 2020 date is a valid entry. Only the
 * future is bounded — a start time more than five minutes ahead is a field error (DR-75 item 5),
 * because a run that has not happened cannot be logged.
 */

export interface ManualEntryFormProps {
  busy: boolean;
  onSubmit: (draft: ActivityDraft) => void;
}

const METERS_PER_KM = 1000;
const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3_600;

/** How far ahead of `now` a start time may be before it is refused (DR-75 item 5). */
const FUTURE_TOLERANCE_MS = 5 * 60 * 1000;

const LOCAL_DATE_TIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const DECIMAL_PATTERN = /^\d+(?:\.\d+)?$/;
const WHOLE_NUMBER_PATTERN = /^\d+$/;
const MM_SS_PATTERN = /^(\d{1,3}):([0-5]\d)$/;
const H_MM_SS_PATTERN = /^(\d{1,2}):([0-5]\d):([0-5]\d)$/;

/** Bounded, value-free field messages: a pasted URL or a script payload is never echoed back. */
const INVALID_START_TIME_MESSAGE = 'Enter a valid local date and time';
const FUTURE_START_TIME_MESSAGE = 'Start time cannot be more than 5 minutes in the future';
const INVALID_DISTANCE_MESSAGE = 'Enter the distance in kilometers';
const INVALID_DURATION_MESSAGE = 'Enter the duration as mm:ss or h:mm:ss';
const INVALID_NUMBER_MESSAGE = 'Enter a whole number or leave the field empty';

const SUBMIT_LABEL = 'Save run';

export function ManualEntryForm({ busy, onSubmit }: ManualEntryFormProps): ReactElement {
  const { now, timeZone } = useImportServices();

  const [startTime, setStartTime] = useState('');
  const [distanceKm, setDistanceKm] = useState('');
  const [duration, setDuration] = useState('');
  const [avgHr, setAvgHr] = useState('');
  const [rpe, setRpe] = useState('');
  const [painFlag, setPainFlag] = useState(false);
  const [note, setNote] = useState('');
  const [issues, setIssues] = useState<readonly ActivityDraftIssue[]>([]);

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    if (busy) {
      return;
    }

    const collected: ActivityDraftIssue[] = [];

    const startTimeInstant = toInstant(startTime, timeZone);
    if (startTimeInstant === null) {
      collected.push({ path: 'startTime', message: INVALID_START_TIME_MESSAGE });
    } else if (isTooFarInTheFuture(startTimeInstant, now())) {
      collected.push({ path: 'startTime', message: FUTURE_START_TIME_MESSAGE });
    }

    const distanceValue = parseDecimal(distanceKm);
    const distanceM = distanceValue === null ? null : Math.round(distanceValue * METERS_PER_KM);
    if (distanceM === null) {
      collected.push({ path: 'distanceM', message: INVALID_DISTANCE_MESSAGE });
    }

    const movingTimeS = parseDuration(duration);
    if (movingTimeS === null) {
      collected.push({ path: 'movingTimeS', message: INVALID_DURATION_MESSAGE });
    }

    const avgHrValue = readOptionalWhole(avgHr, 'avgHr', collected);
    const rpeValue = readOptionalWhole(rpe, 'rpe', collected);

    if (collected.length > 0 || startTimeInstant === null || distanceM === null) {
      setIssues(collected);
      return;
    }

    if (movingTimeS === null) {
      setIssues(collected);
      return;
    }

    // One validation contract: the shared draft schema owns every bound (distance, duration,
    // heart-rate sanity, RPE 1-10 and the 200-character note).
    const result = activityDraftSchema.safeParse({
      source: 'manual',
      startTime: startTimeInstant,
      distanceM,
      movingTimeS,
      // A manual entry records no elapsed time and no file-derived measurement.
      elapsedTimeS: null,
      avgHr: avgHrValue,
      maxHr: null,
      cadence: null,
      elevationGainM: null,
      rpe: rpeValue,
      painFlag,
      note: note === '' ? null : note,
      laps: [],
      fileSha256: null,
      // The save path owns the link: `resolvePlannedSessionId` runs against the stored plan.
      plannedSessionId: null,
    });

    if (!result.success) {
      setIssues(
        result.error.issues.map((issue) => ({
          path: issue.path.map((segment) => String(segment)).join('.'),
          message: issue.message,
        })),
      );
      return;
    }

    setIssues([]);
    onSubmit(result.data);
  }

  return (
    <form className="flex flex-col gap-3" onSubmit={handleSubmit} noValidate>
      <Field
        id="manual-start-time"
        label="Date and time"
        type="datetime-local"
        value={startTime}
        disabled={busy}
        invalid={hasIssue(issues, 'startTime')}
        onChange={setStartTime}
      />
      <Field
        id="manual-distance"
        label="Distance (km)"
        type="text"
        inputMode="decimal"
        value={distanceKm}
        disabled={busy}
        invalid={hasIssue(issues, 'distanceM')}
        onChange={setDistanceKm}
      />
      <Field
        id="manual-duration"
        label="Duration (mm:ss or h:mm:ss)"
        type="text"
        inputMode="numeric"
        value={duration}
        disabled={busy}
        invalid={hasIssue(issues, 'movingTimeS')}
        onChange={setDuration}
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field
          id="manual-avg-hr"
          label="Average heart rate (bpm)"
          type="text"
          inputMode="numeric"
          value={avgHr}
          disabled={busy}
          invalid={hasIssue(issues, 'avgHr')}
          onChange={setAvgHr}
        />
        <Field
          id="manual-rpe"
          label="RPE (1-10)"
          type="text"
          inputMode="numeric"
          value={rpe}
          disabled={busy}
          invalid={hasIssue(issues, 'rpe')}
          onChange={setRpe}
        />
      </div>

      <div className="flex items-center gap-3">
        <input
          id="manual-pain-flag"
          type="checkbox"
          checked={painFlag}
          disabled={busy}
          onChange={(event) => {
            setPainFlag(event.target.checked);
          }}
          className="h-11 w-11 rounded border border-[var(--border)]"
        />
        <label htmlFor="manual-pain-flag" className="text-sm font-medium text-[var(--foreground)]">
          Pain flag
        </label>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="manual-note" className="text-sm font-medium text-[var(--foreground)]">
          Notes
        </label>
        <textarea
          id="manual-note"
          value={note}
          rows={3}
          disabled={busy}
          aria-invalid={hasIssue(issues, 'note') || undefined}
          onChange={(event) => {
            setNote(event.target.value);
          }}
          className="min-h-11 w-full rounded-md border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-base text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] aria-invalid:border-[var(--destructive)] min-h-11 w-full px-2 py-2 text-sm"
        />
        {/* No `maxLength`: a too-long note is rejected with a field error, never shortened. */}
        <span className="text-sm text-[var(--muted-foreground)]">Up to 200 characters.</span>
      </div>

      {issues.length > 0 ? (
        <div role="alert" className="flex flex-col gap-1 text-sm text-red-700">
          {issues.map((issue) => (
            <p key={`${issue.path}:${issue.message}`}>{`${issue.path}: ${issue.message}`}</p>
          ))}
        </div>
      ) : null}

      <button
        type="submit"
        disabled={busy}
        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-transparent bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] min-h-11 px-4 text-sm font-medium disabled:opacity-60"
      >
        {busy ? 'Saving…' : SUBMIT_LABEL}
      </button>
    </form>
  );
}

interface FieldProps {
  id: string;
  label: string;
  type: 'text' | 'datetime-local';
  inputMode?: 'numeric' | 'decimal';
  value: string;
  disabled: boolean;
  invalid: boolean;
  onChange: (value: string) => void;
}

function Field({
  id,
  label,
  type,
  inputMode,
  value,
  disabled,
  invalid,
  onChange,
}: FieldProps): ReactElement {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-[var(--foreground)]">
        {label}
      </label>
      <input
        id={id}
        type={type}
        inputMode={inputMode}
        value={value}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        onChange={(event) => {
          onChange(event.target.value);
        }}
        className="min-h-11 w-full rounded-md border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-base text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] aria-invalid:border-[var(--destructive)] min-h-11 w-full px-2 py-2 text-sm"
      />
    </div>
  );
}

function hasIssue(issues: readonly ActivityDraftIssue[], path: string): boolean {
  return issues.some((issue) => issue.path === path);
}

/**
 * Is `startTime` more than five minutes after `now`? A clock value that cannot be parsed skips
 * the check (the schema still bounds the instant itself); nothing is guessed about the run.
 */
function isTooFarInTheFuture(startTime: string, now: string): boolean {
  const startMs = Date.parse(startTime);
  const nowMs = Date.parse(now);

  if (!Number.isFinite(startMs) || !Number.isFinite(nowMs)) {
    return false;
  }

  return startMs - nowMs > FUTURE_TOLERANCE_MS;
}

interface WallTime {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
}

/** Wall-clock parts of one instant in an explicit IANA zone (`h23`, so midnight is `00`). */
function wallTimeOf(epochMs: number, timeZone: string): WallTime | null {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

  const values = new Map<string, number>();

  for (const part of formatter.formatToParts(epochMs)) {
    if (part.type === 'literal') {
      continue;
    }

    const value = Number(part.value);
    if (!Number.isFinite(value)) {
      return null;
    }

    values.set(part.type, value);
  }

  const year = values.get('year');
  const month = values.get('month');
  const day = values.get('day');
  const hour = values.get('hour');
  const minute = values.get('minute');
  const second = values.get('second');

  if (
    year === undefined ||
    month === undefined ||
    day === undefined ||
    hour === undefined ||
    minute === undefined ||
    second === undefined
  ) {
    return null;
  }

  return { year, month, day, hour, minute, second };
}

/** The zone's offset from UTC at one instant, in milliseconds (fixed-point, no DST table). */
function zoneOffsetMs(epochMs: number, timeZone: string): number | null {
  const wall = wallTimeOf(epochMs, timeZone);

  if (wall === null) {
    return null;
  }

  return (
    Date.UTC(wall.year, wall.month - 1, wall.day, wall.hour, wall.minute, wall.second) - epochMs
  );
}

/**
 * Interpret a `datetime-local` value as wall-clock time in `timeZone` and return the UTC instant
 * with milliseconds, or `null` when the value is not a real local time (a DST gap, an impossible
 * date, a malformed string). Nothing is guessed: save is blocked instead.
 */
function toInstant(localValue: string, timeZone: string): string | null {
  const match = LOCAL_DATE_TIME_PATTERN.exec(localValue);

  if (match === null) {
    return null;
  }

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const hour = Number(match[4]);
  const minute = Number(match[5]);

  if (year < 1000 || month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59) {
    return null;
  }

  const requested = Date.UTC(year, month - 1, day, hour, minute, 0);

  let epochMs: number;

  try {
    const firstOffset = zoneOffsetMs(requested, timeZone);
    const secondOffset =
      firstOffset === null ? null : zoneOffsetMs(requested - firstOffset, timeZone);

    if (firstOffset === null || secondOffset === null) {
      return null;
    }

    epochMs = requested - secondOffset;
  } catch {
    // An unknown IANA zone fails closed.
    return null;
  }

  const wall = wallTimeOf(epochMs, timeZone);

  if (
    wall === null ||
    wall.year !== year ||
    wall.month !== month ||
    wall.day !== day ||
    wall.hour !== hour ||
    wall.minute !== minute
  ) {
    return null;
  }

  return utcInstant(epochMs) || null;
}

/**
 * The UTC ISO-8601 form of an instant, milliseconds included.
 *
 * Formatted from the instant's UTC wall-clock parts rather than a `Date` instance: this module
 * owns no clock (the `now` seam is injected), so it constructs no `Date` at all.
 */
function utcInstant(epochMs: number): string {
  const wall = wallTimeOf(epochMs, 'UTC');

  if (wall === null) {
    return '';
  }

  const milliseconds = ((epochMs % 1000) + 1000) % 1000;

  return (
    `${pad(wall.year, 4)}-${pad(wall.month, 2)}-${pad(wall.day, 2)}` +
    `T${pad(wall.hour, 2)}:${pad(wall.minute, 2)}:${pad(wall.second, 2)}.${pad(milliseconds, 3)}Z`
  );
}

function pad(value: number, width: number): string {
  return String(value).padStart(width, '0');
}

function readOptionalWhole(
  text: string,
  path: string,
  issues: ActivityDraftIssue[],
): number | null {
  const trimmed = text.trim();

  if (trimmed === '') {
    return null;
  }

  if (!WHOLE_NUMBER_PATTERN.test(trimmed)) {
    issues.push({ path, message: INVALID_NUMBER_MESSAGE });
    return null;
  }

  const value = Number(trimmed);

  if (!Number.isFinite(value)) {
    issues.push({ path, message: INVALID_NUMBER_MESSAGE });
    return null;
  }

  return value;
}

function parseDecimal(text: string): number | null {
  const trimmed = text.trim();

  return DECIMAL_PATTERN.test(trimmed) ? Number(trimmed) : null;
}

function parseDuration(text: string): number | null {
  const trimmed = text.trim();
  const short = MM_SS_PATTERN.exec(trimmed);

  if (short !== null) {
    return Number(short[1]) * SECONDS_PER_MINUTE + Number(short[2]);
  }

  const long = H_MM_SS_PATTERN.exec(trimmed);

  if (long !== null) {
    return (
      Number(long[1]) * SECONDS_PER_HOUR + Number(long[2]) * SECONDS_PER_MINUTE + Number(long[3])
    );
  }

  return null;
}
