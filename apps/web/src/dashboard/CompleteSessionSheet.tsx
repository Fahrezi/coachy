import { useEffect, useState, type ReactElement } from 'react';

import {
  localDateSchema,
  stripControlChars,
  type Activity,
  type PlannedSession,
  type RunReview,
} from '@coach/shared';

import {
  SessionCompletionError,
  saveSessionCompletion,
  undoSessionCompletion,
  updateSessionCompletion,
  type CompleteSessionInput,
} from '../activity/completeSession';
import type { AppServices } from '../app/services';
import { ScaleRow } from '../reviews/components/ScaleRow';
import { REVIEW_UI_EN, formatReviewUi } from '../reviews/translation';
import { GlassButton, GlassField, GlassSheet } from '../ui/glass';

/**
 * The inline completion/update sheet opened from Home (Phase 13 Tasks 6-7).
 *
 * One sheet saves the actual activity plus the quick run review (RPE, felt strength, optional
 * average HR and note). It prefills the planned date/distance/duration when creating and the
 * stored values when updating. Saving stays disabled until both required ratings are selected;
 * every other field is validated on submit and errors are shown as one bounded sentence.
 */
const TEXT = REVIEW_UI_EN.completeSession;
const NOTE_MAX = 200;
const METERS_PER_KM = 1000;
const SECONDS_PER_MINUTE = 60;
const SECONDS_PER_HOUR = 3_600;

const DECIMAL_PATTERN = /^\d+(?:\.\d+)?$/;
const WHOLE_PATTERN = /^\d+$/;
const MM_SS_PATTERN = /^(\d{1,3}):([0-5]\d)$/;
const H_MM_SS_PATTERN = /^(\d{1,2}):([0-5]\d):([0-5]\d)$/;

const RPE_OPTIONS = Array.from({ length: 10 }, (_unused, index) => ({
  value: index + 1,
  label: String(index + 1),
}));

const FELT_STRENGTH_OPTIONS = [1, 2, 3, 4, 5].map((value) => ({
  value,
  label: String(value),
}));

export interface CompleteSessionSheetProps {
  readonly open: boolean;
  readonly planId: string | null;
  readonly session: PlannedSession | null;
  readonly todayLocalDate: string;
  readonly services: AppServices;
  readonly existingActivity?: Activity | null;
  readonly existingReview?: RunReview | null;
  readonly onClose: () => void;
  readonly onSaved: (result: { readonly activity: Activity; readonly review: RunReview }) => void;
  readonly onUndone?: () => void;
}

function formatKmInput(meters: number): string {
  const km = meters / METERS_PER_KM;

  return Number.isInteger(km) ? String(km) : String(Math.round(km * 100) / 100);
}

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

function formatDurationInput(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(safe / SECONDS_PER_HOUR);
  const minutes = Math.floor((safe % SECONDS_PER_HOUR) / SECONDS_PER_MINUTE);
  const seconds = safe % SECONDS_PER_MINUTE;

  return hours > 0
    ? `${String(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${String(minutes)}:${pad(seconds)}`;
}

function plannedDurationInput(session: PlannedSession | null): string {
  if (session === null) {
    return '';
  }

  const target = session.targets.find((item) => item.paceSecPerKm !== null);

  if (target === undefined || target.paceSecPerKm === null || session.plannedDistanceM <= 0) {
    return '';
  }

  return formatDurationInput(
    Math.round((session.plannedDistanceM / METERS_PER_KM) * target.paceSecPerKm),
  );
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

/** `null` when empty, `undefined` when malformed, otherwise the whole number. */
function parseOptionalWhole(text: string): number | null | undefined {
  const trimmed = text.trim();

  if (trimmed === '') {
    return null;
  }

  if (!WHOLE_PATTERN.test(trimmed)) {
    return undefined;
  }

  const value = Number(trimmed);

  return Number.isFinite(value) ? value : undefined;
}

function errorMessageFor(caught: unknown): string {
  if (caught instanceof SessionCompletionError) {
    switch (caught.code) {
      case 'duplicate':
        return TEXT.errorDuplicate;
      case 'not-found':
        return TEXT.errorNotFound;
      case 'store':
        return TEXT.errorStore;
      default:
        return TEXT.errorInvalid;
    }
  }

  return TEXT.errorStore;
}

export function CompleteSessionSheet({
  open,
  planId,
  session,
  todayLocalDate,
  services,
  existingActivity = null,
  existingReview = null,
  onClose,
  onSaved,
  onUndone,
}: CompleteSessionSheetProps): ReactElement {
  const [localDate, setLocalDate] = useState(
    () => existingActivity?.localDate ?? session?.date ?? todayLocalDate,
  );
  const [distanceKm, setDistanceKm] = useState(() =>
    existingActivity === null
      ? formatKmInput(session?.plannedDistanceM ?? 0)
      : formatKmInput(existingActivity.distanceM),
  );
  const [duration, setDuration] = useState(() =>
    existingActivity === null
      ? plannedDurationInput(session)
      : formatDurationInput(existingActivity.movingTimeS),
  );
  const [avgHr, setAvgHr] = useState(() =>
    existingActivity?.avgHr === null || existingActivity?.avgHr === undefined
      ? ''
      : String(existingActivity.avgHr),
  );
  const [rpe, setRpe] = useState<number | null>(
    existingReview?.rpe ?? existingActivity?.rpe ?? null,
  );
  const [feltStrength, setFeltStrength] = useState<number | null>(
    existingReview?.feltStrength ?? null,
  );
  const [note, setNote] = useState(() => existingActivity?.note ?? existingReview?.note ?? '');
  const [saving, setSaving] = useState(false);
  const [undoing, setUndoing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || session === null) {
      return;
    }

    setLocalDate(existingActivity?.localDate ?? session.date);
    setDistanceKm(
      existingActivity === null
        ? formatKmInput(session.plannedDistanceM)
        : formatKmInput(existingActivity.distanceM),
    );
    setDuration(
      existingActivity === null
        ? plannedDurationInput(session)
        : formatDurationInput(existingActivity.movingTimeS),
    );
    setAvgHr(
      existingActivity?.avgHr === null || existingActivity?.avgHr === undefined
        ? ''
        : String(existingActivity.avgHr),
    );
    setRpe(existingReview?.rpe ?? existingActivity?.rpe ?? null);
    setFeltStrength(existingReview?.feltStrength ?? null);
    setNote(existingActivity?.note ?? existingReview?.note ?? '');
    setError(null);
  }, [open, session?.id, existingActivity?.id, existingReview?.id]);

  const noteHint = `${formatReviewUi(REVIEW_UI_EN.note.hint, { max: String(NOTE_MAX) })} — ${formatReviewUi(
    REVIEW_UI_EN.note.counter,
    { count: String(note.length), max: String(NOTE_MAX) },
  )}`;

  async function handleSave(): Promise<void> {
    if (
      saving ||
      undoing ||
      planId === null ||
      session === null ||
      rpe === null ||
      feltStrength === null
    ) {
      setError(TEXT.errorInvalid);
      return;
    }

    if (localDateSchema.safeParse(localDate).success === false) {
      setError(TEXT.errorInvalid);
      return;
    }

    const distanceValue = parseDecimal(distanceKm);

    if (distanceValue === null || distanceValue <= 0) {
      setError(TEXT.errorInvalid);
      return;
    }

    const durationS = parseDuration(duration);

    if (durationS === null) {
      setError(TEXT.errorInvalid);
      return;
    }

    const avgHrValue = parseOptionalWhole(avgHr);

    if (avgHrValue === undefined) {
      setError(TEXT.errorInvalid);
      return;
    }

    const cleanedNote = stripControlChars(note).slice(0, NOTE_MAX);
    const input: CompleteSessionInput = {
      planId,
      plannedSessionId: session.id,
      weekNo: session.weekNo,
      localDate,
      distanceKm: distanceValue,
      durationS,
      avgHr: avgHrValue,
      rpe,
      feltStrength,
      ...(cleanedNote === '' ? {} : { note: cleanedNote }),
    };

    setSaving(true);
    setError(null);

    try {
      const result =
        existingActivity === null
          ? await saveSessionCompletion(services, input)
          : await updateSessionCompletion(services, input);
      onSaved(result);
      onClose();
    } catch (caught) {
      setError(errorMessageFor(caught));
    } finally {
      setSaving(false);
    }
  }

  async function handleUndo(): Promise<void> {
    if (existingActivity === null || saving || undoing) {
      return;
    }

    setUndoing(true);
    setError(null);

    try {
      await undoSessionCompletion(services, existingActivity.id);
      onUndone?.();
      onClose();
    } catch {
      setError(TEXT.errorUndo);
    } finally {
      setUndoing(false);
    }
  }

  return (
    <GlassSheet
      open={open}
      onClose={onClose}
      title={existingActivity === null ? TEXT.heading : TEXT.editHeading}
    >
      {session === null ? null : (
        <div className="flex flex-col gap-3">
          <p className="text-base font-semibold text-[var(--foreground)]">{session.title}</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <GlassField id="complete-session-date" label={TEXT.dateLabel}>
              <input
                id="complete-session-date"
                type="date"
                value={localDate}
                disabled={saving}
                onChange={(event) => {
                  setLocalDate(event.target.value);
                  setError(null);
                }}
                className="min-h-11 w-full rounded-md border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-base text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] aria-invalid:border-[var(--destructive)] min-h-11 w-full"
              />
            </GlassField>
            <GlassField id="complete-session-distance" label={TEXT.distanceLabel}>
              <input
                id="complete-session-distance"
                type="text"
                inputMode="decimal"
                value={distanceKm}
                disabled={saving}
                onChange={(event) => {
                  setDistanceKm(event.target.value);
                  setError(null);
                }}
                className="min-h-11 w-full rounded-md border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-base text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] aria-invalid:border-[var(--destructive)] min-h-11 w-full"
              />
            </GlassField>
            <GlassField id="complete-session-duration" label={TEXT.durationLabel}>
              <input
                id="complete-session-duration"
                type="text"
                inputMode="numeric"
                value={duration}
                disabled={saving}
                onChange={(event) => {
                  setDuration(event.target.value);
                  setError(null);
                }}
                className="min-h-11 w-full rounded-md border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-base text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] aria-invalid:border-[var(--destructive)] min-h-11 w-full"
              />
            </GlassField>
            <GlassField id="complete-session-avg-hr" label={TEXT.avgHrLabel}>
              <input
                id="complete-session-avg-hr"
                type="text"
                inputMode="numeric"
                value={avgHr}
                disabled={saving}
                onChange={(event) => {
                  setAvgHr(event.target.value);
                  setError(null);
                }}
                className="min-h-11 w-full rounded-md border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-base text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] aria-invalid:border-[var(--destructive)] min-h-11 w-full"
              />
            </GlassField>
          </div>

          <ScaleRow
            legend={REVIEW_UI_EN.runReview.rpeLegend}
            options={RPE_OPTIONS}
            value={rpe}
            disabled={saving}
            onChange={(value: number) => {
              setRpe(value);
              setError(null);
            }}
          />
          <ScaleRow
            legend={REVIEW_UI_EN.runReview.feltStrengthLegend}
            options={FELT_STRENGTH_OPTIONS}
            value={feltStrength}
            disabled={saving}
            onChange={(value: number) => {
              setFeltStrength(value);
              setError(null);
            }}
          />

          <GlassField id="complete-session-note" label={REVIEW_UI_EN.note.label} hint={noteHint}>
            <textarea
              id="complete-session-note"
              value={note}
              rows={3}
              maxLength={NOTE_MAX}
              disabled={saving}
              onChange={(event) => {
                setNote(stripControlChars(event.target.value).slice(0, NOTE_MAX));
                setError(null);
              }}
              className="min-h-11 w-full rounded-md border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-base text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] aria-invalid:border-[var(--destructive)] min-h-11 w-full"
            />
          </GlassField>

          {error === null ? null : (
            <p role="alert" className="text-base font-medium text-[var(--primary-strong)]">
              {error}
            </p>
          )}

          <div className="flex flex-wrap gap-2">
            <GlassButton
              variant="primary"
              disabled={saving || undoing || rpe === null || feltStrength === null}
              onClick={() => {
                void handleSave();
              }}
            >
              {saving ? TEXT.saving : TEXT.save}
            </GlassButton>
            {existingActivity === null ? null : (
              <GlassButton
                variant="secondary"
                disabled={saving || undoing}
                onClick={() => {
                  void handleUndo();
                }}
              >
                {undoing ? TEXT.undoing : TEXT.undo}
              </GlassButton>
            )}
          </div>
        </div>
      )}
    </GlassSheet>
  );
}
