import { parseActivityFile } from './parse';
import { ImportError, type ImportErrorCode } from './parse/errors';
import type { ParsedActivity } from './parse/schema';

/**
 * The Web Worker adapter for the activity import (REQ-F03-1, DR-74 §B).
 *
 * This is the only module that receives worker messages, and it is deliberately a thin one:
 * `self.onmessage` -> `parseActivityFile(fileName, bytes)` -> one reply. There is no logging, no
 * DOM, no storage and no other logic, so every behaviour worth testing lives in the pure parse
 * modules (which run unchanged in `node`, in jsdom and here).
 *
 * The reply is a discriminated union, never a throw:
 *  - `{ ok: true, value }` — a validated `ParsedActivity`;
 *  - `{ ok: false, code, message }` — the bounded `ImportError` message, which never contains the
 *    file name, the file content or any record value (DR-75 item 11).
 */

interface ParseRequest {
  readonly fileName: string;
  readonly bytes: Uint8Array;
}

/** One reply message. A plain object: structured-cloneable, no class instance crosses the wire. */
type ParseReply =
  | { readonly ok: true; readonly value: ParsedActivity }
  | { readonly ok: false; readonly code: ImportErrorCode; readonly message: string };

/** The slice of the worker global this adapter touches; no other API is used. */
interface ParseWorkerScope {
  onmessage: ((event: MessageEvent<unknown>) => void) | null;
  postMessage(message: ParseReply): void;
}

const scope = self as unknown as ParseWorkerScope;

scope.onmessage = (event: MessageEvent<unknown>): void => {
  let reply: ParseReply;

  try {
    const request = readRequest(event.data);
    reply = { ok: true, value: parseActivityFile(request.fileName, request.bytes) };
  } catch (error) {
    // Every throwable path becomes the failure shape; the message is already bounded and
    // value-free when it comes from the parse layer.
    const failure = error instanceof ImportError ? error : new ImportError('corrupt');
    reply = { ok: false, code: failure.code, message: failure.message };
  }

  scope.postMessage(reply);
};

/**
 * Read the request shape, refusing anything else. The message is untrusted input like the file
 * itself, so an unknown payload is `corrupt` rather than a `TypeError` escaping the worker.
 */
function readRequest(data: unknown): ParseRequest {
  if (typeof data !== 'object' || data === null) {
    throw new ImportError('corrupt');
  }

  const candidate = data as { fileName?: unknown; bytes?: unknown };
  const { fileName, bytes } = candidate;

  if (typeof fileName !== 'string' || !isByteArray(bytes)) {
    throw new ImportError('corrupt');
  }

  return { fileName, bytes };
}

/** Checked by tag rather than `instanceof`: a cloned byte array is the same thing across realms. */
function isByteArray(value: unknown): value is Uint8Array {
  return Object.prototype.toString.call(value) === '[object Uint8Array]';
}
