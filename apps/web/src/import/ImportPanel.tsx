import { useRef, useState, type ChangeEvent, type ReactElement } from 'react';

import { buildActivityRecord, createActivityId, deriveLocalDate } from './activity';
import type { ActivityStore } from './activityStore';
import { findDuplicate, sha256Hex } from './duplicates';
import { MAX_IMPORT_BYTES } from './parse';
import { IMPORT_ERROR_MESSAGES, ImportError } from './parse/errors';
import type { ParsedActivity } from './parse/schema';
import { PreviewForm } from './PreviewForm';
import { useImportServices } from './services';
import type { ActivityDraft } from './types';

/**
 * The upload -> parse -> preview -> save panel that lives on `/plan` (REQ-F03-4 … REQ-F03-7).
 *
 * The state machine is exactly `idle | checking | parsing | preview | saving | saved | error`:
 * a size gate runs **before** `parseFile`, the parse runs in the injected worker client, the
 * duplicate check runs against the local store and is re-evaluated on every save attempt, and one
 * `saveActivity` call writes exactly one record. Nothing leaves the device: no network call, no
 * console output, and every message is a bounded constant that never echoes the file name, the
 * file content or a pasted value outside the local date and the distance.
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

/** One stored activity as the store returns it (no `@coach/shared` import in this module). */
type StoredActivity = Awaited<ReturnType<ActivityStore['listActivities']>>[number];

interface SelectedFile {
  /** Lowercase 64-hex digest of exactly the bytes that were parsed. */
  readonly digest: string;
}

export function ImportPanel(): ReactElement {
  const { store, parseFile, now, timeZone } = useImportServices();

  const [state, setState] = useState<ImportPanelState>('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [parsed, setParsed] = useState<ParsedActivity | null>(null);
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

    let existing: StoredActivity[];

    try {
      existing = await store.listActivities();
    } catch {
      fail(SAVE_ERROR_MESSAGE);
      return;
    }

    // Re-evaluated on every save attempt, including after the preview was edited (REQ-F03-7):
    // an edit can bring the draft within the similarity window of an existing run.
    const duplicate = findDuplicate(
      { fileSha256: digest, startTime: draft.startTime, distanceM: draft.distanceM },
      existing,
    );

    if (duplicate.duplicate) {
      fail(
        duplicateMessage(
          existing,
          duplicate.matchedId,
          { startTime: draft.startTime, distanceM: draft.distanceM },
          timeZone,
        ),
      );
      return;
    }

    try {
      const instant = now();
      const record = buildActivityRecord(
        { ...draft, fileSha256: digest, plannedSessionId: null },
        {
          id: createActivityId(Date.parse(instant), (count) =>
            globalThis.crypto.getRandomValues(new Uint8Array(count)),
          ),
          now: instant,
          localDate: deriveLocalDate(draft.startTime, timeZone),
        },
      );

      // Exactly one write per save (REQ-F03-6).
      await store.saveActivity(record);
    } catch {
      fail(SAVE_ERROR_MESSAGE);
      return;
    }

    selected.current = null;
    setParsed(null);
    setErrorMessage('');
    setState('saved');
  }

  return (
    <section className="flex flex-col gap-3 rounded border border-slate-200 bg-white p-4">
      <p className="text-base text-slate-700">{HINT}</p>

      {state === 'idle' ? (
        <div className="flex flex-col gap-1">
          <label htmlFor="import-file" className="text-sm font-medium text-slate-800">
            Activity file
          </label>
          <input
            id="import-file"
            type="file"
            accept=".fit,.gpx,.tcx"
            onChange={(event) => {
              void selectFile(event);
            }}
            className="min-h-11 w-full rounded border border-slate-300 bg-white px-2 py-2 text-sm text-slate-900"
          />
          <span className="text-sm text-slate-600">{INPUT_HINT}</span>
        </div>
      ) : null}

      {state === 'parsing' || state === 'checking' ? (
        <p role="status" className="text-base text-slate-700">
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
            className="min-h-11 rounded bg-slate-900 px-4 text-sm font-medium text-white"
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
          <p role="status" className="text-base text-slate-700">
            {SAVE_SUCCESS_MESSAGE}
          </p>
          <button
            type="button"
            onClick={reset}
            className="min-h-11 rounded border border-slate-300 bg-white px-4 text-sm font-medium text-slate-800"
          >
            Import another
          </button>
        </div>
      ) : null}
    </section>
  );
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
