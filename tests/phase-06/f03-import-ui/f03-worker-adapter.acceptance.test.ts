/**
 * F03 — the Web Worker boundary, adapter side (REQ-F03-1; AC-F03-7, AC-F03-8).
 *
 * Contract under test (feature card REQ-F03-1 + DR-74 §B):
 * - `apps/web/src/import/parse.worker.ts` registers a message handler on the worker
 *   scope at module load, hands the message to `parseActivityFile(fileName, bytes)`
 *   and posts back exactly one reply: `{ ok: true, value }` or
 *   `{ ok: false, code, message }`.
 * - Every throwable path becomes the failure shape — nothing escapes the handler, so
 *   a fuzzed or malformed message can never crash the worker (build plan Phase 7:
 *   "a fuzzed file does not crash the worker").
 * - Nothing is logged, and no message can echo file content or a file name.
 *
 * The worker scope is a double installed on `globalThis` before the module is
 * imported (`f03-worker-support.ts`); `postMessage` performs a real structured clone,
 * so a reply that could not cross the worker boundary fails here.
 */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { ImportError, parseActivityFile } from '../../../apps/web/src/import/parse';
import { GPX_MALFORMED, GPX_RUN } from '../../fixtures/phase-06/activity-files';
import {
  createWorkerScopeDouble,
  installWorkerScope,
  type InstalledWorkerScope,
  type WorkerScopeDouble,
} from './f03-worker-support';

/** The documented `ImportError` codes; nothing else may escape the parse layer. */
const DOCUMENTED_CODES = ['too-large', 'unsupported-format', 'corrupt', 'no-records'];

/** The pinned, value-free corrupt-file message (DR-75 item 11). */
const CORRUPT_MESSAGE = new ImportError('corrupt').message;

let scope: WorkerScopeDouble;
let installed: InstalledWorkerScope;

beforeAll(async () => {
  scope = createWorkerScopeDouble();
  installed = installWorkerScope(scope);

  // The adapter registers its handler at module scope, so the scope double has to be
  // in place before the import.
  await import('../../../apps/web/src/import/parse.worker');
});

afterAll(() => {
  installed.restore();
});

beforeEach(() => {
  scope.reset();
});

/** Deliver one inbound message and wait for the reply it produced. */
async function dispatchForReply(data: unknown): Promise<Record<string, unknown>> {
  scope.dispatch(data);

  await vi.waitFor(
    () => {
      expect(scope.replies).toHaveLength(1);
    },
    { timeout: 5_000 },
  );

  return scope.replies[0] as Record<string, unknown>;
}

describe('REQ-F03-1 — the worker adapter answers with exactly one reply', () => {
  it('replies { ok: true, value } with the parsed activity for a valid file', async () => {
    const reply = await dispatchForReply({
      fileName: GPX_RUN.fileName,
      bytes: GPX_RUN.bytes,
    });

    expect(Object.keys(reply).sort()).toEqual(['ok', 'value']);
    expect(reply.ok).toBe(true);
    expect(reply.value).toEqual(parseActivityFile(GPX_RUN.fileName, GPX_RUN.bytes));

    // The double structured-cloned the reply on the way out, so reaching this line
    // proves the value can cross the worker boundary.
    expect(scope.replies).toHaveLength(1);
  });

  it('replies { ok: false, code, message } with the pinned corrupt message and no file content', async () => {
    const reply = await dispatchForReply({
      fileName: GPX_MALFORMED.fileName,
      bytes: GPX_MALFORMED.bytes,
    });

    expect(Object.keys(reply).sort()).toEqual(['code', 'message', 'ok']);
    expect(reply.ok).toBe(false);
    expect(reply.code).toBe('corrupt');

    const message = String(reply.message);
    expect(message).toBe(CORRUPT_MESSAGE);
    expect(message.length).toBeLessThanOrEqual(200);
    expect(message).not.toContain(GPX_MALFORMED.fileName);
    expect(message).not.toContain('gpxtpx');
  });

  it('converts every throwable path to a failure reply and never logs or crashes', async () => {
    const consoleSpies = (['log', 'error', 'warn', 'info', 'debug'] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => undefined),
    );

    // (a) A well-formed envelope whose `bytes` is not a byte array: a throwable path
    // inside the parse entry point must still come back as the failure shape.
    const notBytes = await dispatchForReply({
      fileName: 'run.gpx',
      bytes: 'not-a-byte-array',
    });
    expect(notBytes.ok).toBe(false);
    expect(DOCUMENTED_CODES).toContain(String(notBytes.code));
    expect(String(notBytes.message).length).toBeLessThanOrEqual(200);

    scope.reset();

    // (b) An empty upload: no records, still a typed failure rather than a crash.
    const empty = await dispatchForReply({ fileName: 'run.fit', bytes: new Uint8Array(0) });
    expect(empty.ok).toBe(false);
    expect(DOCUMENTED_CODES).toContain(String(empty.code));

    scope.reset();

    // (c) A payload with no shape at all must not throw out of the handler. Whether the
    // adapter replies or drops it is not pinned here; "no unhandled crash" is.
    expect(() => {
      scope.dispatch(undefined);
    }).not.toThrow();
    expect(() => {
      scope.dispatch(null);
    }).not.toThrow();

    // REQ-F03-1: nothing is logged — no file name, no bytes, no health data (AGENTS).
    expect(consoleSpies.flatMap((spy) => spy.mock.calls)).toEqual([]);
  });
});
