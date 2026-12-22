/**
 * F03 — the Web Worker boundary, client side (REQ-F03-2; AC-F03-8, AC-F03-12).
 *
 * Contract under test (feature card REQ-F03-2 + DR-74 §B):
 * - `workerClient.ts` is the only `new Worker(` call site and a **one-shot** client:
 *   every call posts the request, resolves on the first reply, rejects with
 *   `ImportError` on a failure reply, on a worker `error` event, or after a **10 s**
 *   timeout, and terminates the worker in **every** outcome.
 * - No `console.` output and no network of any kind; the parse itself never runs on
 *   the main thread (pinned by `f03-purity-pins.test.mjs`).
 *
 * `Worker` does not exist in jsdom/node (DR-74 §C), so the runner is injected through
 * the card's `createWorker` option and driven by `f03-worker-support.ts`.
 */
import { afterEach, describe, expect, it, vi } from 'vitest';

import { ImportError, parseActivityFile } from '../../../apps/web/src/import/parse';
import type { ParseFile } from '../../../apps/web/src/import/workerClient';
import { createWorkerParseFile } from '../../../apps/web/src/import/workerClient';
import { GPX_RUN } from '../../fixtures/phase-06/activity-files';
import { syntheticParsed } from './f03-fakes';
import {
  createFakeWorkerDouble,
  findBytesInMessage,
  findStringsInMessage,
  type FakeWorkerDouble,
} from './f03-worker-support';

const DOCUMENTED_CODES = ['too-large', 'unsupported-format', 'corrupt', 'no-records'];

interface ClientHarness {
  readonly parseFile: ParseFile;
  readonly workers: FakeWorkerDouble[];
}

/** A client whose `createWorker` hands out recording doubles. */
function createClient(options: { timeoutMs?: number } = {}): ClientHarness {
  const workers: FakeWorkerDouble[] = [];
  const parseFile = createWorkerParseFile({
    ...(options.timeoutMs === undefined ? {} : { timeoutMs: options.timeoutMs }),
    createWorker: (): Worker => {
      const worker = createFakeWorkerDouble();
      workers.push(worker);
      return worker as unknown as Worker;
    },
  });

  return { parseFile, workers };
}

interface Tracked<T> {
  done: boolean;
  value?: T;
  error?: unknown;
}

/** Watch a promise without letting a rejection go unhandled. */
function track<T>(promise: Promise<T>): Tracked<T> {
  const state: Tracked<T> = { done: false };
  promise.then(
    (value) => {
      state.done = true;
      state.value = value;
    },
    (error: unknown) => {
      state.done = true;
      state.error = error;
    },
  );

  return state;
}

/** The first worker the client constructed, waiting until it exists. */
async function firstWorker(harness: ClientHarness): Promise<FakeWorkerDouble> {
  await vi.waitFor(() => {
    expect(harness.workers).toHaveLength(1);
  });

  return harness.workers[0] as FakeWorkerDouble;
}

afterEach(() => {
  vi.useRealTimers();
});

describe('REQ-F03-2 — one-shot worker client', () => {
  it('posts the file name and bytes once, resolves with the first reply and terminates the worker', async () => {
    const harness = createClient();
    const expected = parseActivityFile(GPX_RUN.fileName, GPX_RUN.bytes);
    const promise = harness.parseFile(GPX_RUN.fileName, GPX_RUN.bytes);

    const worker = await firstWorker(harness);
    await vi.waitFor(() => {
      expect(worker.posted).toHaveLength(1);
    });

    expect(findStringsInMessage(worker.posted[0])).toContain(GPX_RUN.fileName);
    const sentBytes = findBytesInMessage(worker.posted[0]);
    expect(sentBytes).not.toBeNull();
    expect(Array.from(sentBytes ?? new Uint8Array())).toEqual(Array.from(GPX_RUN.bytes));

    worker.emitMessage({ ok: true, value: expected });

    await expect(promise).resolves.toEqual(expected);
    expect(worker.terminations).toHaveLength(1);
  });

  it('rejects with the failure reply as an ImportError and terminates the worker', async () => {
    const harness = createClient();
    const promise = harness.parseFile(GPX_RUN.fileName, GPX_RUN.bytes);
    const tracked = track(promise);

    const worker = await firstWorker(harness);
    await vi.waitFor(() => {
      expect(worker.posted).toHaveLength(1);
    });

    worker.emitMessage({
      ok: false,
      code: 'too-large',
      message: new ImportError('too-large').message,
    });

    await promise.catch(() => undefined);
    expect(tracked.done).toBe(true);
    expect(tracked.error).toBeInstanceOf(ImportError);
    expect((tracked.error as ImportError).code).toBe('too-large');
    expect(worker.terminations).toHaveLength(1);
  });

  it('rejects with an ImportError on a worker error event and terminates the worker', async () => {
    const harness = createClient();
    const promise = harness.parseFile(GPX_RUN.fileName, GPX_RUN.bytes);
    const tracked = track(promise);

    const worker = await firstWorker(harness);
    worker.emitError('uncaught exception in the worker');

    await promise.catch(() => undefined);
    expect(tracked.done).toBe(true);
    expect(tracked.error).toBeInstanceOf(ImportError);

    const error = tracked.error as ImportError;
    expect(DOCUMENTED_CODES).toContain(error.code);
    expect(error.message.length).toBeLessThanOrEqual(200);
    expect(error.message).not.toContain('uncaught exception');
    expect(worker.terminations).toHaveLength(1);
  });

  it('rejects with ImportError corrupt after exactly 10 s, terminates and clears its timer', async () => {
    vi.useFakeTimers();
    const harness = createClient();

    const promise = harness.parseFile(GPX_RUN.fileName, GPX_RUN.bytes);
    const tracked = track(promise);

    await vi.advanceTimersByTimeAsync(0);
    expect(harness.workers).toHaveLength(1);
    const worker = harness.workers[0] as FakeWorkerDouble;
    expect(worker.posted).toHaveLength(1);

    // 1 ms short of the pinned 10 s budget: still pending.
    await vi.advanceTimersByTimeAsync(9_999);
    expect(tracked.done).toBe(false);
    expect(worker.terminations).toHaveLength(0);

    await vi.advanceTimersByTimeAsync(1);
    expect(tracked.done).toBe(true);
    expect(tracked.error).toBeInstanceOf(ImportError);
    expect((tracked.error as ImportError).code).toBe('corrupt');
    expect(worker.terminations).toHaveLength(1);

    // The timeout timer is cleared, so nothing is left scheduled after the settle.
    expect(vi.getTimerCount()).toBe(0);
  });

  it('is one-shot per call: a late reply after the timeout changes nothing and the timer is honoured', async () => {
    vi.useFakeTimers();
    const harness = createClient({ timeoutMs: 50 });

    const promise = harness.parseFile(GPX_RUN.fileName, GPX_RUN.bytes);
    const tracked = track(promise);

    await vi.advanceTimersByTimeAsync(50);
    expect(tracked.done).toBe(true);
    expect((tracked.error as ImportError).code).toBe('corrupt');

    const worker = harness.workers[0] as FakeWorkerDouble;
    expect(worker.terminations).toHaveLength(1);
    expect(vi.getTimerCount()).toBe(0);

    // A reply that arrives after the settle is inert: no second resolution, no throw.
    expect(() => {
      worker.emitMessage({ ok: true, value: syntheticParsed() });
    }).not.toThrow();
    expect(tracked.value).toBeUndefined();
    expect(tracked.error).toBeInstanceOf(ImportError);
    expect(worker.terminations).toHaveLength(1);

    // A second call gets its own worker (the first one was terminated).
    const secondCall = track(harness.parseFile(GPX_RUN.fileName, GPX_RUN.bytes));
    await vi.advanceTimersByTimeAsync(0);
    expect(harness.workers).toHaveLength(2);
    expect(harness.workers[1]).not.toBe(worker);

    await vi.advanceTimersByTimeAsync(50);
    expect(secondCall.done).toBe(true);
    expect(harness.workers[1]?.terminations).toHaveLength(1);
  });
});
