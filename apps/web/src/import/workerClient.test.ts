import { afterEach, describe, expect, it, vi } from 'vitest';

import { ImportError } from './parse/errors';
import { DEFAULT_PARSE_TIMEOUT_MS, createWorkerParseFile } from './workerClient';

/** The one reply value the client accepts: a schema-valid `ParsedActivity`. */
const PARSED = {
  source: 'gpx',
  startTime: '2026-01-05T05:00:00.000Z',
  distanceM: 5_000,
  movingTimeS: 1_800,
  elapsedTimeS: 1_900,
  avgHr: 150,
  maxHr: 165,
  cadence: 80,
  elevationGainM: 40,
  laps: [{ index: 1, distanceM: 1_000, durationS: 360, avgHr: 150 }],
  splitSource: 'laps',
} as const;

const BYTES = new Uint8Array([1, 2, 3]);

type Listener = (event: unknown) => void;

/** A worker double: jsdom hosts no real `Worker`, so the client is driven through this seam. */
class FakeWorker {
  readonly posted: unknown[] = [];
  terminated = false;

  readonly #listeners = new Map<string, Set<Listener>>();

  addEventListener(type: string, listener: Listener): void {
    const set = this.#listeners.get(type) ?? new Set<Listener>();
    set.add(listener);
    this.#listeners.set(type, set);
  }

  removeEventListener(type: string, listener: Listener): void {
    this.#listeners.get(type)?.delete(listener);
  }

  postMessage(message: unknown): void {
    this.posted.push(message);
  }

  terminate(): void {
    this.terminated = true;
  }

  emit(type: string, data?: unknown): void {
    for (const listener of this.#listeners.get(type) ?? []) {
      listener({ data });
    }
  }

  listenerCount(): number {
    let total = 0;
    for (const set of this.#listeners.values()) {
      total += set.size;
    }
    return total;
  }
}

function workerDouble(fake: FakeWorker): Worker {
  return fake as unknown as Worker;
}

function fakeWorkerFactory(fake: FakeWorker): () => Worker {
  return () => workerDouble(fake);
}

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe('createWorkerParseFile', () => {
  it('posts the file name and bytes, resolves the first reply and terminates the worker', async () => {
    const fake = new FakeWorker();
    const parseFile = createWorkerParseFile({ createWorker: fakeWorkerFactory(fake) });

    const pending = parseFile('run.gpx', BYTES);
    fake.emit('message', { ok: true, value: PARSED });

    await expect(pending).resolves.toStrictEqual(PARSED);
    expect(fake.posted).toStrictEqual([{ fileName: 'run.gpx', bytes: BYTES }]);
    expect(fake.terminated).toBe(true);
    expect(fake.listenerCount()).toBe(0);
  });

  it('rejects with the worker failure code and bounded message', async () => {
    const fake = new FakeWorker();
    const parseFile = createWorkerParseFile({ createWorker: fakeWorkerFactory(fake) });

    const pending = parseFile('run.gpx', BYTES);
    fake.emit('message', { ok: false, code: 'too-large', message: 'This file is too large.' });

    await expect(pending).rejects.toBeInstanceOf(ImportError);
    await expect(pending).rejects.toMatchObject({
      code: 'too-large',
      message: 'This file is too large.',
    });
    expect(fake.terminated).toBe(true);
  });

  it('falls back to the documented message and code for a hostile failure reply', async () => {
    const fake = new FakeWorker();
    const parseFile = createWorkerParseFile({ createWorker: fakeWorkerFactory(fake) });

    const pending = parseFile('run.gpx', BYTES);
    fake.emit('message', { ok: false, code: 'not-a-code', message: 42 });

    await expect(pending).rejects.toMatchObject({
      code: 'corrupt',
      message: 'This file could not be read. It is corrupt or not an activity file.',
    });
  });

  it('rejects with ImportError on a worker error event', async () => {
    const fake = new FakeWorker();
    const parseFile = createWorkerParseFile({ createWorker: fakeWorkerFactory(fake) });

    const pending = parseFile('run.gpx', BYTES);
    fake.emit('error', new Error('boom'));

    await expect(pending).rejects.toMatchObject({ name: 'ImportError', code: 'corrupt' });
    expect(fake.terminated).toBe(true);
  });

  it('rejects with ImportError after the 10 s reply deadline and terminates the worker', async () => {
    vi.useFakeTimers();
    const fake = new FakeWorker();
    const parseFile = createWorkerParseFile({ createWorker: fakeWorkerFactory(fake) });

    const pending = parseFile('run.gpx', BYTES);
    const rejection = expect(pending).rejects.toMatchObject({ code: 'corrupt' });

    await vi.advanceTimersByTimeAsync(DEFAULT_PARSE_TIMEOUT_MS - 1);
    expect(fake.terminated).toBe(false);

    await vi.advanceTimersByTimeAsync(1);
    await rejection;
    expect(fake.terminated).toBe(true);
  });

  it('honours an injected timeout budget', async () => {
    vi.useFakeTimers();
    const fake = new FakeWorker();
    const parseFile = createWorkerParseFile({
      timeoutMs: 25,
      createWorker: fakeWorkerFactory(fake),
    });

    const pending = parseFile('run.gpx', BYTES);
    const rejection = expect(pending).rejects.toBeInstanceOf(ImportError);

    await vi.advanceTimersByTimeAsync(25);
    await rejection;
  });

  it('rejects a reply whose value violates the parse contract', async () => {
    const fake = new FakeWorker();
    const parseFile = createWorkerParseFile({ createWorker: fakeWorkerFactory(fake) });

    const pending = parseFile('run.gpx', BYTES);
    fake.emit('message', { ok: true, value: { ...PARSED, distanceM: 0 } });

    await expect(pending).rejects.toMatchObject({ code: 'corrupt' });
    expect(fake.terminated).toBe(true);
  });

  it('rejects when the reply is not a known shape', async () => {
    const fake = new FakeWorker();
    const parseFile = createWorkerParseFile({ createWorker: fakeWorkerFactory(fake) });

    const pending = parseFile('run.gpx', BYTES);
    fake.emit('message', 'not-a-reply');

    await expect(pending).rejects.toBeInstanceOf(ImportError);
  });

  it('rejects when the worker cannot be created and never posts', async () => {
    const parseFile = createWorkerParseFile({
      createWorker: () => {
        throw new Error('no worker support');
      },
    });

    await expect(parseFile('run.gpx', BYTES)).rejects.toMatchObject({ code: 'corrupt' });
  });

  it('settles once: a second reply after the first changes nothing', async () => {
    const fake = new FakeWorker();
    const parseFile = createWorkerParseFile({ createWorker: fakeWorkerFactory(fake) });

    const pending = parseFile('run.gpx', BYTES);
    fake.emit('message', { ok: true, value: PARSED });
    fake.emit('message', { ok: false, code: 'corrupt', message: 'second' });

    await expect(pending).resolves.toStrictEqual(PARSED);
  });
});
