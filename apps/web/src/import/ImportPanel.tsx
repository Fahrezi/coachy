import { useRef, useState, type ChangeEvent, type ReactElement } from 'react';

import { buildActivityRecord, createActivityId, deriveLocalDate } from './activity';
import type { ActivityStore } from './activityStore';
import { findDuplicate, sha256Hex } from './duplicates';
import { ManualEntryForm } from './ManualEntryForm';
import { resolvePlannedSessionId } from './match';
import { MAX_IMPORT_BYTES } from './parse';
import { IMPORT_ERROR_MESSAGES, ImportError } from './parse/errors';
import type { ParsedActivity } from './parse/schema';
import { PreviewForm } from './PreviewForm';
import { useImportServices } from './services';
import type { ActivityDraft } from './types';

/**
 * The import section of `/plan`: the upload -> parse -> preview -> save flow plus the manual
 * entry path (REQ-F03-4 … REQ-F03-7, REQ-F04-1, REQ-F04-2).
 *
 * The file state machine is exactly `idle | checking | parsing | preview | saving | saved |
 * error`: a size gate runs **before** `parseFile`, the parse runs in the injected worker client,
 * the duplicate check runs against the local store and is re-evaluated on every save attempt, and
 * one `saveActivity` call writes exactly one record. The manual form is a second entry point into
 * the very same `saveActivityDraft` call, so the duplicate rule, the planned-session link and the
 * single write can never diverge between the two paths (REQ-F04-2).
 *
 * Nothing leaves the device: no network call, no console output, and every message is a bounded
 * constant that never echoes the file name, the file content or a pasted value outside the local
 * date and the distance.
 */

export type ImportPanelState =
  'idle' | 'checking' | 'parsing' | 'preview' | 'saving' | 'saved' | 'error';

const HINT =
  'Import a FIT, GPX or TCX file from this device. Files up to 10 MB are read on this device only.';
const INPUT_HINT = 'FIT, GPX or TCX, up to 10 MB.';
const PARSING_TEXT = 'Parsing the file on this device…';
const CHECKING_TEXT = 'Checking for duplicates…';
const DUPLICATE_MESSAGE_PREFIX = 'Already imported for ';
const SAVE_SUCCESS_MESSAGE = 'Activity saved.';
const SAVE_ERROR_MESSAGE = 'The activity could not be saved. Try again.';
const MANUAL_REVEAL_LABEL = 'Enter a run manually';
const MANUAL_HEADING = 'Add a run manually';

/** One stored activity as the store returns it (no `@coach/shared` import in this module). */
type StoredActivity = Awaited<ReturnType<ActivityStore['listActivities']>>[number];

/** One stored plan as the store returns it. */
type StoredPlan = Awaited<ReturnType<ActivityStore['listPlans']>>[number];

interface SelectedFile {
  /** Lowercase 64-hex digest of exactly the bytes that were parsed. */
  readonly digest: string;
}

export interface ImportPanelProps {
  /** Called after exactly one activity has been written, so the route can re-derive its matches. */
  onSaved?: () => void;
}

export function ImportPanel({ onSaved }: ImportPanelProps = {}): ReactElement {
  const { store, parseFile, now, timeZone } = useImportServices();

  const [state, setState] = useState<ImportPanelState>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [parsed, setParsed] = useState<ParsedActivity | null>(null);
  const [manualOpen, setManualOpen] = useState(false);
  const [manualBusy, setManualBusy] = useState(false);
  const [manualFeedback, setManualFeedback] = useState<{
    readonly tone: 'status' | 'alert';
    readonly text: string;
  } | null>(null);
  const selected = useRef<SelectedFile | null>(null);

  function fail(message: string): void {
    selected.current = null;
    setParsed(null);
    setErrorMessage(message);
    setState('error');
  }

  function reset(): void {
    selected.current = null;
    setParsed(null);
    setErrorMessage('');
    setState('idle');
  }

  async function selectFile(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const input = event.currentTarget;
    const file = input.files?.[0];

    // Clear the picker so choosing the same file again still fires a change event.
    input.value = '';

    if (file === undefined) {
      // Empty selection or a cancelled dialog: the current state is left untouched.
      return;
    }

    // The size gate runs before a single byte is parsed (AC-F03-1, REQ-F03-4).
    if (file.size > MAX_IMPORT_BYTES) {
      fail(IMPORT_ERROR_MESSAGES['too-large']);
      return;
    }

    setErrorMessage('');
    setParsed(null);
    setState('parsing');

    let bytes: Uint8Array;

    try {
      bytes = new Uint8Array(await file.arrayBuffer());
    } catch {
      fail(IMPORT_ERROR_MESSAGES.corrupt);
      return;
    }

    let result: ParsedActivity;

    try {
      result = await parseFile(file.name, bytes);
    } catch (error) {
      fail(errorMessageOf(error));
      return;
    }

    setState('checking');

    let digest: string;

    try {
      digest = await sha256Hex(bytes);
    } catch {
      fail(IMPORT_ERROR_MESSAGES.corrupt);
      return;
    }

    let existing: StoredActivity[];

    try {
      existing = await store.listActivities();
    } catch {
      fail(SAVE_ERROR_MESSAGE);
      return;
    }

    const duplicate = findDuplicate(
      { fileSha256: digest, startTime: result.startTime, distanceM: result.distanceM },
      existing,
    );

    if (duplicate.duplicate) {
      fail(
        duplicateMessage(
          existing,
          duplicate.matchedId,
          { startTime: result.startTime, distanceM: result.distanceM },
          timeZone,
        ),
      );
      return;
    }

    selected.current = { digest };
    setParsed(result);
    setState('preview');
  }

  async function save(draft: ActivityDraft): Promise<void> {
    const digest = selected.current?.digest ?? null;

    if (digest === null) {
      fail(SAVE_ERROR_MESSAGE);
      return;
    }

    setErrorMessage('');
    setState('saving');

    // The file path and the manual path share exactly one save call (REQ-F04-2), so the
    // duplicate rule, the planned-session link and the single write can never diverge.
    const result = await saveActivityDraft({
      draft: { ...draft, fileSha256: digest },
      store,
      now: now(),
      timeZone,
    });

    if (!result.ok) {
      fail(result.message);
      return;
    }

    selected.current = null;
    setParsed(null);
    setErrorMessage('');
    setState('saved');
    onSaved?.();
  }

  /**
   * Save a typed-in run through the one shared save call (REQ-F04-2).
   *
   * A refusal (duplicate, adapter failure, unusable zone) is reported in a bounded message and
   * the form stays on screen, so the owner can correct the entry instead of starting over. A
   * success re-reads nothing here: the route owns the derived read and refreshes through `onSaved`.
   */
  async function saveManual(draft: ActivityDraft): Promise<void> {
    setManualBusy(true);
    setManualFeedback(null);

    const result = await saveActivityDraft({ draft, store, now: now(), timeZone });

    setManualBusy(false);

    if (!result.ok) {
      setManualFeedback({ tone: 'alert', text: result.message });
      return;
    }

    setManualFeedback({ tone: 'status', text: SAVE_SUCCESS_MESSAGE });
    onSaved?.();
  }

  return (
    <section className="rounded-lg border border-[var(--border)] bg-[var(--card)] text-[var(--card-foreground)] shadow-[var(--shadow-card)] flex flex-col gap-3 p-4">
      <p className="text-base text-[var(--muted-foreground)]">{HINT}</p>

      {state === 'idle' ? (
        <div className="flex flex-col gap-1">
          <label htmlFor="import-file" className="text-sm font-medium text-[var(--foreground)]">
            Activity file
          </label>
          <input
            id="import-file"
            type="file"
            accept=".fit,.gpx,.tcx"
            onChange={(event) => {
              void selectFile(event);
            }}
            className="min-h-11 w-full rounded-md border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-base text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] aria-invalid:border-[var(--destructive)] min-h-11 w-full px-2 py-2 text-sm"
          />
          <span className="text-sm text-[var(--muted-foreground)]">{INPUT_HINT}</span>
        </div>
      ) : null}

      {state === 'parsing' || state === 'checking' ? (
        <p role="status" className="text-base text-[var(--muted-foreground)]">
          {state === 'parsing' ? PARSING_TEXT : CHECKING_TEXT}
        </p>
      ) : null}

      {state === 'error' ? (
        <div className="flex flex-col gap-2">
          <p role="alert" className="text-base text-red-700">
            {errorMessage}
          </p>
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-transparent bg-[var(--primary)] text-[var(--primary-foreground)] hover:bg-[var(--primary-hover)] min-h-11 px-4 text-sm font-medium"
          >
            Start over
          </button>
        </div>
      ) : null}

      {(state === 'preview' || state === 'saving') && parsed !== null ? (
        <PreviewForm
          parsed={parsed}
          busy={state === 'saving'}
          onSubmit={(draft) => {
            void save(draft);
          }}
          onCancel={reset}
        />
      ) : null}

      {state === 'saved' ? (
        <div className="flex flex-col gap-2">
          <p role="status" className="text-base text-[var(--muted-foreground)]">
            {SAVE_SUCCESS_MESSAGE}
          </p>
          <button
            type="button"
            onClick={reset}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] min-h-11 px-4 text-sm font-medium"
          >
            Import another
          </button>
        </div>
      ) : null}

      {/* The manual entry path (REQ-F04-1): one reveal control while it is closed, so the file
          flow keeps its F03 idle shape, and the form itself once it is open. */}
      <div className="flex flex-col gap-3 border-t border-[var(--border)] pt-3">
        <h2 className="text-lg font-semibold">{MANUAL_HEADING}</h2>
        {manualOpen ? (
          <ManualEntryForm
            busy={manualBusy}
            onSubmit={(draft) => {
              void saveManual(draft);
            }}
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              setManualOpen(true);
            }}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] min-h-11 px-4 text-sm font-medium"
          >
            {MANUAL_REVEAL_LABEL}
          </button>
        )}

        {manualFeedback === null ? null : manualFeedback.tone === 'status' ? (
          <p role="status" className="text-base text-[var(--muted-foreground)]">
            {manualFeedback.text}
          </p>
        ) : (
          <p role="alert" className="text-base text-red-700">
            {manualFeedback.text}
          </p>
        )}
      </div>
    </section>
  );
}

/**
 * The plan a save links against and a match is derived from (REQ-F04-8).
 *
 * One plan is in force at a time: the most recently updated record wins, and an exact timestamp
 * tie resolves to the lowest id, so the choice never depends on storage order. `null` when no
 * plan has been generated yet.
 */
export function selectPlan(plans: readonly StoredPlan[]): StoredPlan | null {
  let best: StoredPlan | null = null;

  for (const plan of plans) {
    if (best === null) {
      best = plan;
      continue;
    }

    const planMs = Date.parse(plan.updatedAt);
    const bestMs = Date.parse(best.updatedAt);

    if (!Number.isFinite(planMs) || !Number.isFinite(bestMs)) {
      if (plan.id < best.id) {
        best = plan;
      }
      continue;
    }

    if (planMs > bestMs || (planMs === bestMs && plan.id < best.id)) {
      best = plan;
    }
  }

  return best;
}

export interface SaveActivityDraftInput {
  readonly draft: ActivityDraft;
  readonly store: ActivityStore;
  /** The save instant (UTC ISO-8601 with milliseconds): the record timestamps and ULID clock. */
  readonly now: string;
  /** The IANA zone `localDate` is derived in (DR-75 item 6). */
  readonly timeZone: string;
}

/** The refusals a save can produce; every message is bounded and value-free (DR-75 item 11). */
export type SaveActivityDraftResult =
  { readonly ok: true } | { readonly ok: false; readonly message: string };

/**
 * The single write path shared by the file import and the manual form (REQ-F03-6, REQ-F04-2).
 *
 * In order: re-read the activities, refuse a duplicate (zero writes), read the plan, resolve the
 * planned-session link, build exactly one `Activity` through the shared `activitySchema` and
 * perform exactly one `store.saveActivity`. The duplicate check runs on **every** attempt, so an
 * edited preview or a repeated manual entry cannot slip past it, and nothing is logged, retried or
 * written partially.
 */
export async function saveActivityDraft(
  input: SaveActivityDraftInput,
): Promise<SaveActivityDraftResult> {
  const { draft, store, now, timeZone } = input;

  let existing: StoredActivity[];

  try {
    existing = await store.listActivities();
  } catch {
    return { ok: false, message: SAVE_ERROR_MESSAGE };
  }

  const duplicate = findDuplicate(
    { fileSha256: draft.fileSha256, startTime: draft.startTime, distanceM: draft.distanceM },
    existing,
  );

  if (duplicate.duplicate) {
    return {
      ok: false,
      message: duplicateMessage(
        existing,
        duplicate.matchedId,
        { startTime: draft.startTime, distanceM: draft.distanceM },
        timeZone,
      ),
    };
  }

  let plans: StoredPlan[];

  try {
    plans = await store.listPlans();
  } catch {
    return { ok: false, message: SAVE_ERROR_MESSAGE };
  }

  try {
    // One identity, one clock and one `localDate` for the whole save.
    const deps = {
      id: createActivityId(Date.parse(now), (count) =>
        globalThis.crypto.getRandomValues(new Uint8Array(count)),
      ),
      now,
      localDate: deriveLocalDate(draft.startTime, timeZone),
    };

    // The link is resolved from the record the plan would see (its `localDate` and distance),
    // so `resolvePlannedSessionId` stays the one definition of "the session this run belongs to".
    const unlinked = buildActivityRecord({ ...draft, plannedSessionId: null }, deps);
    const plannedSessionId = resolvePlannedSessionId(selectPlan(plans), unlinked);
    const record =
      plannedSessionId === null
        ? unlinked
        : buildActivityRecord({ ...draft, plannedSessionId }, deps);

    // Exactly one write per save (REQ-F03-6, REQ-F04-2).
    await store.saveActivity(record);
  } catch {
    return { ok: false, message: SAVE_ERROR_MESSAGE };
  }

  return { ok: true };
}

/** A thrown parse failure is shown by its bounded `ImportError` message; nothing else escapes. */
function errorMessageOf(error: unknown): string {
  return error instanceof ImportError ? error.message : IMPORT_ERROR_MESSAGES.corrupt;
}

/**
 * The duplicate message: `Already imported for <local date> (<distance> km)`.
 *
 * The matched record supplies the date and distance, so the message never repeats the file name,
 * the file content or any value the user typed (REQ-F03-7, DR-75 item 11). Without a matched
 * record (never produced by `findDuplicate`) the candidate's own date and distance are used.
 */
function duplicateMessage(
  existing: readonly StoredActivity[],
  matchedId: string | null,
  candidate: { readonly startTime: string; readonly distanceM: number },
  timeZone: string,
): string {
  const matched =
    matchedId === null ? undefined : existing.find((activity) => activity.id === matchedId);

  if (matched !== undefined) {
    return `${DUPLICATE_MESSAGE_PREFIX}${matched.localDate} (${formatKm(matched.distanceM)} km)`;
  }

  return `${DUPLICATE_MESSAGE_PREFIX}${safeLocalDate(candidate.startTime, timeZone)} (${formatKm(candidate.distanceM)} km)`;
}

function safeLocalDate(startTime: string, timeZone: string): string {
  try {
    return deriveLocalDate(startTime, timeZone);
  } catch {
    return startTime.slice(0, 10);
  }
}

function formatKm(meters: number): string {
  return (meters / 1000).toFixed(2);
}
