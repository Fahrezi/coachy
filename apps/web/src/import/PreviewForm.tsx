import { useState, type FormEvent, type ReactElement } from 'react';

import type { ParsedActivity } from './parse/schema';
import { useImportServices } from './services';
import { activityDraftSchema, type ActivityDraft, type ActivityDraftIssue } from './types';

/**
 * The editable preview of a parsed file (REQ-F03-5).
 *
 * The form shows exactly what the file said — distance in kilometers, moving time as `mm:ss` or
 * `h:mm:ss`, the heart-rate, cadence and elevation measurements, the read-only laps — and adds the
 * four things a file cannot know: RPE, the pain flag and a note. It builds an `ActivityDraft` and
 * validates it with `activityDraftSchema`, so the values handed to the save path are always a
 * draft the shared `Activity` schema can store.
 *
 * Times are wall-clock in the injected IANA zone (DR-75 item 6): the `datetime-local` value is
 * interpreted in `timeZone`, and a value that cannot be converted to a UTC instant blocks save
 * with a field error instead of being guessed.
 */

export interface PreviewFormProps {
  parsed: ParsedActivity;
  busy: boolean;
  onSubmit: (draft: ActivityDraft) => void;
  onCancel: () => void;
}

const METERS_PER_KM = 1000;
const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3_600;

const LOCAL_DATE_TIME_PATTERN = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;
const DECIMAL_PATTERN = /^\d+(?:\.\d+)?$/;
const WHOLE_NUMBER_PATTERN = /^\d+$/;
const MM_SS_PATTERN = /^(\d{1,3}):([0-5]\d)$/;
const H_MM_SS_PATTERN = /^(\d{1,2}):([0-5]\d):([0-5]\d)$/;

/** Bounded, value-free field messages: a pasted URL or a script payload is never echoed back. */
const INVALID_START_TIME_MESSAGE = 'Enter a valid local start time';
const INVALID_DISTANCE_MESSAGE = 'Enter the distance in kilometers';
const INVALID_DURATION_MESSAGE = 'Enter the moving time as mm:ss or h:mm:ss';
const INVALID_NUMBER_MESSAGE = 'Enter a whole number or leave the field empty';

export function PreviewForm({ parsed, busy, onSubmit, onCancel }: PreviewFormProps): ReactElement {
  const { timeZone } = useImportServices();

  const [startTime, setStartTime] = useState(() =>
    initialLocalStartTime(parsed.startTime, timeZone),
  );
  const [distanceKm, setDistanceKm] = useState(() => formatKm(parsed.distanceM));
  const [movingTime, setMovingTime] = useState(() => formatDuration(parsed.movingTimeS));
  const [avgHr, setAvgHr] = useState(() => numberText(parsed.avgHr));
  const [maxHr, setMaxHr] = useState(() => numberText(parsed.maxHr));
  const [cadence, setCadence] = useState(() => numberText(parsed.cadence));
  const [elevationGainM, setElevationGainM] = useState(() => numberText(parsed.elevationGainM));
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
    }

    const distanceValue = parseDecimal(distanceKm);
    const distanceM = distanceValue === null ? null : Math.round(distanceValue * METERS_PER_KM);
    if (distanceM === null) {
      collected.push({ path: 'distanceM', message: INVALID_DISTANCE_MESSAGE });
    }

    const movingTimeS = parseDuration(movingTime);
    if (movingTimeS === null) {
      collected.push({ path: 'movingTimeS', message: INVALID_DURATION_MESSAGE });
    }

    const avgHrValue = readOptionalWhole(avgHr, 'avgHr', collected);
    const maxHrValue = readOptionalWhole(maxHr, 'maxHr', collected);
    const cadenceValue = readOptionalWhole(cadence, 'cadence', collected);
    const elevationValue = readOptionalWhole(elevationGainM, 'elevationGainM', collected);
    const rpeValue = readOptionalWhole(rpe, 'rpe', collected);

    if (collected.length > 0) {
      setIssues(collected);
      return;
    }

    // Narrowing only: the three `null` cases above already pushed a field error.
    if (startTimeInstant === null || distanceM === null || movingTimeS === null) {
      setIssues(collected);
      return;
    }

    const result = activityDraftSchema.safeParse({
      source: parsed.source,
      startTime: startTimeInstant,
      distanceM,
      movingTimeS,
      elapsedTimeS: parsed.elapsedTimeS,
      avgHr: avgHrValue,
      maxHr: maxHrValue,
      cadence: cadenceValue,
      elevationGainM: elevationValue,
      rpe: rpeValue,
      painFlag,
      note: note === '' ? null : note,
      laps: parsed.laps.map((lap) => ({ ...lap })),
      // The panel supplies the digest of the file bytes; the form never sees the bytes.
      fileSha256: null,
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
        id="preview-start-time"
        label="Start time"
        type="datetime-local"
        value={startTime}
        disabled={busy}
        invalid={hasIssue(issues, 'startTime')}
        onChange={setStartTime}
      />
      <Field
        id="preview-distance"
        label="Distance (km)"
        type="text"
        inputMode="decimal"
        value={distanceKm}
        disabled={busy}
        invalid={hasIssue(issues, 'distanceM')}
        onChange={setDistanceKm}
      />
      <Field
        id="preview-moving-time"
        label="Moving time (mm:ss or h:mm:ss)"
        type="text"
        inputMode="numeric"
        value={movingTime}
        disabled={busy}
        invalid={hasIssue(issues, 'movingTimeS')}
        onChange={setMovingTime}
      />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field
          id="preview-avg-hr"
          label="Average heart rate (bpm)"
          type="text"
          inputMode="numeric"
          value={avgHr}
          disabled={busy}
          invalid={hasIssue(issues, 'avgHr')}
          onChange={setAvgHr}
        />
        <Field
          id="preview-max-hr"
          label="Max heart rate (bpm)"
          type="text"
          inputMode="numeric"
          value={maxHr}
          disabled={busy}
          invalid={hasIssue(issues, 'maxHr')}
          onChange={setMaxHr}
        />
        <Field
          id="preview-cadence"
          label="Cadence (steps per minute)"
          type="text"
          inputMode="numeric"
          value={cadence}
          disabled={busy}
          invalid={hasIssue(issues, 'cadence')}
          onChange={setCadence}
        />
        <Field
          id="preview-elevation"
          label="Elevation gain (m)"
          type="text"
          inputMode="numeric"
          value={elevationGainM}
          disabled={busy}
          invalid={hasIssue(issues, 'elevationGainM')}
          onChange={setElevationGainM}
        />
        <Field
          id="preview-rpe"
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
          id="preview-pain-flag"
          type="checkbox"
          checked={painFlag}
          disabled={busy}
          onChange={(event) => {
            setPainFlag(event.target.checked);
          }}
          className="h-11 w-11 rounded border border-[var(--border)]"
        />
        <label htmlFor="preview-pain-flag" className="text-sm font-medium text-[var(--foreground)]">
          Pain flag
        </label>
      </div>

      <div className="flex flex-col gap-1">
        <label htmlFor="preview-note" className="text-sm font-medium text-[var(--foreground)]">
          Notes
        </label>
        <textarea
          id="preview-note"
          value={note}
          maxLength={200}
          rows={3}
          disabled={busy}
          aria-invalid={hasIssue(issues, 'note') || undefined}
          onChange={(event) => {
            setNote(event.target.value);
          }}
          className="min-h-11 w-full rounded-md border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-base text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] aria-invalid:border-[var(--destructive)] min-h-11 w-full px-2 py-2 text-sm"
        />
        <span className="text-sm text-[var(--muted-foreground)]">Up to 200 characters.</span>
      </div>

      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium text-[var(--foreground)]">Laps (read-only)</p>
        {parsed.laps.length === 0 ? (
          <p className="text-sm text-[var(--muted-foreground)]">This file carries no laps.</p>
        ) : (
          <ul className="flex flex-col gap-1 text-sm text-[var(--muted-foreground)]">
            {parsed.laps.map((lap) => (
              <li key={lap.index}>
                {`${String(lap.index)}. ${formatKm(lap.distanceM)} km · ${formatDuration(lap.durationS)}${
                  lap.avgHr === null ? '' : ` · ${String(lap.avgHr)} bpm`
                }`}
              </li>
            ))}
          </ul>
        )}
      </div>

      {issues.length > 0 ? (
        <div role="alert" className="flex flex-col gap-1 text-sm text-red-700">
          {issues.map((issue) => (
            <p key={`${issue.path}:${issue.message}`}>{`${issue.path}: ${issue.message}`}</p>
          ))}
        </div>
      ) : null}

      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          type="submit"
          disabled={busy}
          className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-transparent bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] min-h-11 px-4 text-sm font-medium disabled:opacity-60"
        >
          {busy ? 'Saving…' : 'Save activity'}
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={onCancel}
          className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] min-h-11 px-4 text-sm font-medium disabled:opacity-60"
        >
          Cancel
        </button>
      </div>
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

/** A date and time inside the injected zone, or `''` when it cannot be shown. */
function initialLocalStartTime(instant: string, timeZone: string): string {
  try {
    return localDateTimeValue(instant, timeZone);
  } catch {
    // An unusable zone leaves the field empty; the field error then blocks save.
    return '';
  }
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

/** The form value of a UTC instant in that zone, `YYYY-MM-DDTHH:mm`. */
function localDateTimeValue(instant: string, timeZone: string): string {
  const epochMs = Date.parse(instant);

  if (!Number.isFinite(epochMs)) {
    return '';
  }

  const wall = wallTimeOf(epochMs, timeZone);

  if (wall === null) {
    return '';
  }

  return `${pad(wall.year, 4)}-${pad(wall.month, 2)}-${pad(wall.day, 2)}T${pad(wall.hour, 2)}:${pad(wall.minute, 2)}`;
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

  return new Date(epochMs).toISOString();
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

function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(safe / SECONDS_PER_HOUR);
  const minutes = Math.floor((safe % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  const seconds = safe % SECONDS_PER_MINUTE;

  return hours > 0
    ? `${String(hours)}:${pad(minutes, 2)}:${pad(seconds, 2)}`
    : `${String(minutes)}:${pad(seconds, 2)}`;
}

function formatKm(meters: number): string {
  return (meters / METERS_PER_KM).toFixed(2);
}

function numberText(value: number | null): string {
  return value === null ? '' : String(value);
}

function pad(value: number, width: number): string {
  return String(value).padStart(width, '0');
}
