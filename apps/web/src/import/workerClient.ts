import { ImportError, type ImportErrorCode } from './parse/errors';
import { validateParsedActivity, type ParsedActivity } from './parse/schema';

/**
 * The one-shot Web Worker client for the activity import (REQ-F03-2, DR-74 §B).
 *
 * This is the only `new Worker(` call site under `apps/web/src`. Each call to the returned
 * `ParseFile` starts a worker, posts the request, and settles on the first reply — the worker is
 * terminated in every outcome, so nothing accumulates and no second reply can arrive.
 *
 * Failure modes, all of them an `ImportError` (never a raw DOM exception):
 *  - the worker replies `{ ok: false, code, message }`;
 *  - the worker fires an `error` or `messageerror` event;
 *  - no reply arrives within the timeout (10 s by default);
 *  - the worker cannot be created or cannot accept the message;
 *  - the reply is malformed or its value fails the parse contract (the worker is a boundary, so
 *    its answer is untrusted input).
 *
 * Nothing is logged here and no bytes are transferred: the caller keeps its buffer, so the save
 * path can hash exactly the file it parsed.
 */

/** Parse one uploaded file in a worker. The seam the UI receives through `ImportServices`. */
export type ParseFile = (fileName: string, bytes: Uint8Array) => Promise<ParsedActivity>;

export interface WorkerParseOptions {
  /** Reply deadline in milliseconds; defaults to `DEFAULT_PARSE_TIMEOUT_MS` (10 s). */
  timeoutMs?: number;
  /** Worker factory seam for tests (jsdom hosts no real `Worker`), DR-74 §C. */
  createWorker?: () => Worker;
}

/** The 10 s reply deadline (REQ-F03-2). */
export const DEFAULT_PARSE_TIMEOUT_MS = 10_000;

const IMPORT_ERROR_CODES: readonly ImportErrorCode[] = [
  'too-large',
  'unsupported-format',
  'corrupt',
  'no-records',
];

/** The message this client posts to the worker. */
interface ParseRequestMessage {
  readonly fileName: string;
  readonly bytes: Uint8Array;
}

export function createWorkerParseFile(options: WorkerParseOptions = {}): ParseFile {
  const timeoutMs = options.timeoutMs ?? DEFAULT_PARSE_TIMEOUT_MS;
  const createWorker = options.createWorker ?? createDefaultWorker;

  return function parseFile(fileName: string, bytes: Uint8Array): Promise<ParsedActivity> {
    return new Promise<ParsedActivity>((resolve, reject) => {
      let worker: Worker;

      try {
        worker = createWorker();
      } catch {
        reject(new ImportError('corrupt'));
        return;
      }

      let settled = false;
      // Started before the request is posted, so even a listener-less worker cannot hang the UI.
      const timer = setTimeout(() => {
        fail();
      }, timeoutMs);

      function finish(settle: () => void): void {
        if (settled) {
          return;
        }

        settled = true;
        clearTimeout(timer);

        worker.removeEventListener('message', onMessage);
        worker.removeEventListener('error', onError);
        worker.removeEventListener('messageerror', onError);

        try {
          // One-shot: whatever happened, this worker never parses a second file.
          worker.terminate();
        } catch {
          // A worker that is already gone needs no cleanup.
        }

        settle();
      }

      function fail(): void {
        finish(() => {
          reject(new ImportError('corrupt'));
        });
      }

      function onMessage(event: MessageEvent<unknown>): void {
        const reply = readReply(event.data);

        if (reply === null) {
          fail();
          return;
        }

        if (reply.ok === false) {
          finish(() => {
            reject(new ImportError(reply.code, reply.message));
          });
          return;
        }

        let value: ParsedActivity;

        try {
          value = validateParsedActivity(reply.value);
        } catch {
          fail();
          return;
        }

        finish(() => {
          resolve(value);
        });
      }

      function onError(): void {
        fail();
      }

      worker.addEventListener('message', onMessage);
      worker.addEventListener('error', onError);
      worker.addEventListener('messageerror', onError);

      const request: ParseRequestMessage = { fileName, bytes };

      try {
        // No transfer list on purpose: the caller's bytes must survive for `sha256Hex`.
        worker.postMessage(request);
      } catch {
        fail();
      }
    });
  };
}

interface FailureReply {
  readonly ok: false;
  readonly code: ImportErrorCode;
  readonly message: string | undefined;
}

interface SuccessReply {
  readonly ok: true;
  readonly value: unknown;
}

/**
 * Shape-check a reply before anything reads it. An unknown `code` falls back to `corrupt` so a
 * hostile or buggy worker cannot invent an error kind; a non-string `message` falls back to the
 * documented constant for the code.
 */
function readReply(data: unknown): SuccessReply | FailureReply | null {
  if (typeof data !== 'object' || data === null) {
    return null;
  }

  const candidate = data as { ok?: unknown; value?: unknown; code?: unknown; message?: unknown };

  if (candidate.ok === true) {
    return { ok: true, value: candidate.value };
  }

  if (candidate.ok !== false) {
    return null;
  }

  const code: ImportErrorCode = isImportErrorCode(candidate.code) ? candidate.code : 'corrupt';
  const message = typeof candidate.message === 'string' ? candidate.message : undefined;

  return { ok: false, code, message };
}

function isImportErrorCode(value: unknown): value is ImportErrorCode {
  return typeof value === 'string' && (IMPORT_ERROR_CODES as readonly string[]).includes(value);
}

/** The real worker: Vite bundles `./parse.worker.ts` as a module worker next to the app. */
function createDefaultWorker(): Worker {
  return new Worker(new URL('./parse.worker.ts', import.meta.url), { type: 'module' });
}
