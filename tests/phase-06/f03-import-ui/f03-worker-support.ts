/**
 * F03 — doubles for the Web Worker boundary.
 *
 * jsdom has no `Worker` and no worker scope (DR-74 §C), so both sides of the
 * boundary are covered with doubles:
 *
 * - `installWorkerScope` fakes the *inside* of a dedicated worker (`self.onmessage`,
 *   `self.addEventListener('message')`, `self.postMessage`) so the thin adapter
 *   `apps/web/src/import/parse.worker.ts` can be imported and driven in `node`
 *   (REQ-F03-1).
 * - `createFakeWorkerDouble` fakes the *outside* of one, so
 *   `createWorkerParseFile({ createWorker })` is exercised without a real worker
 *   (REQ-F03-2, AC-F03-8: one-shot, 10 s timeout, `error` event).
 *
 * Both doubles are inert: no timers, no network, no global state beyond what the
 * caller installs and restores.
 */

/** The `message` payload shape the worker file and the client exchange. */
export interface MessageEventLike {
  readonly data: unknown;
}

type Listener = (event: MessageEventLike) => void;

/* -------------------------------------------------------------------------- */
/* Inside a worker: the global scope double                                    */
/* -------------------------------------------------------------------------- */

export interface WorkerScopeDouble {
  onmessage: Listener | null;
  onmessageerror: Listener | null;
  /** Every message the worker posted back, in order. */
  readonly replies: unknown[];
  addEventListener(type: string, listener: Listener): void;
  removeEventListener(type: string, listener: Listener): void;
  postMessage(message: unknown): void;
  /** Deliver one inbound message to whichever handler the module registered. */
  dispatch(data: unknown): void;
  reset(): void;
}

/**
 * A minimal `DedicatedWorkerGlobalScope`.
 *
 * A message is handled by `onmessage` **or** by the `message` listeners — never both
 * — so one inbound message can only ever produce one reply, whichever registration
 * style the adapter used.
 */
export function createWorkerScopeDouble(): WorkerScopeDouble {
  const listeners = new Map<string, Listener[]>();
  const replies: unknown[] = [];
  let onmessage: Listener | null = null;
  let onmessageerror: Listener | null = null;

  return {
    get onmessage(): Listener | null {
      return onmessage;
    },
    set onmessage(handler: Listener | null) {
      onmessage = handler;
    },
    get onmessageerror(): Listener | null {
      return onmessageerror;
    },
    set onmessageerror(handler: Listener | null) {
      onmessageerror = handler;
    },
    replies,
    addEventListener: (type: string, listener: Listener): void => {
      listeners.set(type, [...(listeners.get(type) ?? []), listener]);
    },
    removeEventListener: (type: string, listener: Listener): void => {
      listeners.set(
        type,
        (listeners.get(type) ?? []).filter((registered) => registered !== listener),
      );
    },
    postMessage: (message: unknown): void => {
      // A structured clone is what a real postMessage performs; keeping it makes an
      // unclonable reply (a function, a class instance) fail here instead of in the
      // browser.
      replies.push(structuredClone(message));
    },
    dispatch: (data: unknown): void => {
      const event: MessageEventLike = { data };
      if (onmessage !== null) {
        onmessage(event);
        return;
      }

      for (const listener of listeners.get('message') ?? []) {
        listener(event);
      }
    },
    reset: (): void => {
      replies.length = 0;
    },
  };
}

/** What `installWorkerScope` put on `globalThis`, so it can be taken back out. */
export interface InstalledWorkerScope {
  restore(): void;
}

/**
 * Install the scope double as `globalThis.self` (and `globalThis.postMessage`
 * / `addEventListener`, which a worker also sees unqualified) and return the
 * undo function. Installs *before* the adapter module is imported, because a worker
 * module registers its handler at module scope.
 */
export function installWorkerScope(scope: WorkerScopeDouble): InstalledWorkerScope {
  const globalObject = globalThis as unknown as Record<string, unknown>;
  const previous = new Map<string, PropertyDescriptor | undefined>();

  const install = (key: string, value: unknown, required: boolean): void => {
    const descriptor = Object.getOwnPropertyDescriptor(globalObject, key);
    try {
      Object.defineProperty(globalObject, key, {
        value,
        configurable: true,
        writable: true,
        enumerable: false,
      });
    } catch (error) {
      if (required) {
        throw error;
      }
      // A non-configurable global (Node's own `addEventListener`) keeps its value; the
      // adapter can still reach the double through `self`.
      return;
    }

    previous.set(key, descriptor);
  };

  /**
   * In a worker, `onmessage` is a property of the *global* scope, so an adapter may
   * register it as `self.onmessage` or as a bare `onmessage`. Both spellings are
   * proxied onto the same double, so either one receives `dispatch`.
   */
  const installAccessor = (key: 'onmessage' | 'onmessageerror'): void => {
    const descriptor = Object.getOwnPropertyDescriptor(globalObject, key);
    try {
      Object.defineProperty(globalObject, key, {
        configurable: true,
        enumerable: false,
        get: () => scope[key],
        set: (handler: Listener | null) => {
          scope[key] = handler;
        },
      });
    } catch {
      return;
    }

    previous.set(key, descriptor);
  };

  // `self` is the one global a worker adapter is guaranteed to use, so it must install.
  install('self', scope, true);
  install('postMessage', scope.postMessage, false);
  install('addEventListener', scope.addEventListener, false);
  install('removeEventListener', scope.removeEventListener, false);
  installAccessor('onmessage');
  installAccessor('onmessageerror');

  return {
    restore: (): void => {
      for (const [key, descriptor] of previous) {
        if (descriptor === undefined) {
          delete globalObject[key];
        } else {
          Object.defineProperty(globalObject, key, descriptor);
        }
      }
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Outside a worker: the `Worker` double                                       */
/* -------------------------------------------------------------------------- */

export interface FakeWorkerDouble {
  /** Every message posted to the worker, in order. */
  readonly posted: unknown[];
  /** How many times the client called `terminate()`. */
  readonly terminations: number[];
  onmessage: Listener | null;
  onerror: ((event: unknown) => void) | null;
  postMessage(message: unknown): void;
  terminate(): void;
  addEventListener(type: string, listener: Listener | ((event: unknown) => void)): void;
  removeEventListener(type: string, listener: Listener | ((event: unknown) => void)): void;
  /** Deliver a reply message (`{ ok: true, value }` / `{ ok: false, … }`). */
  emitMessage(data: unknown): void;
  /** Deliver a worker `error` event (a crash inside the worker). */
  emitError(message?: string): void;
}

/** A `Worker` that records traffic and lets the test answer it. */
export function createFakeWorkerDouble(): FakeWorkerDouble {
  const posted: unknown[] = [];
  const terminations: number[] = [];
  const listeners = new Map<string, ((event: unknown) => void)[]>();
  let onmessage: Listener | null = null;
  let onerror: ((event: unknown) => void) | null = null;

  const emit = (type: string, event: unknown): void => {
    if (type === 'message') {
      const messageEvent = event as MessageEventLike;
      if (onmessage !== null) {
        onmessage(messageEvent);
        return;
      }
    }

    if (type === 'error' && onerror !== null) {
      onerror(event);
      return;
    }

    for (const listener of listeners.get(type) ?? []) {
      listener(event);
    }
  };

  return {
    posted,
    terminations,
    get onmessage(): Listener | null {
      return onmessage;
    },
    set onmessage(handler: Listener | null) {
      onmessage = handler;
    },
    get onerror(): ((event: unknown) => void) | null {
      return onerror;
    },
    set onerror(handler: ((event: unknown) => void) | null) {
      onerror = handler;
    },
    postMessage: (message: unknown): void => {
      posted.push(structuredClone(message));
    },
    terminate: (): void => {
      terminations.push(terminations.length + 1);
    },
    addEventListener: (type: string, listener: Listener | ((event: unknown) => void)): void => {
      listeners.set(type, [...(listeners.get(type) ?? []), listener]);
    },
    removeEventListener: (type: string, listener: Listener | ((event: unknown) => void)): void => {
      listeners.set(
        type,
        (listeners.get(type) ?? []).filter((registered) => registered !== listener),
      );
    },
    emitMessage: (data: unknown): void => {
      emit('message', { data });
    },
    emitError: (message = 'worker crashed'): void => {
      emit('error', { message, preventDefault: (): void => undefined });
    },
  };
}

/* -------------------------------------------------------------------------- */
/* Message inspection                                                         */
/* -------------------------------------------------------------------------- */

/**
 * The `Uint8Array` inside a posted message, wherever the client put it.
 *
 * The card fixes *that* the request carries the file name and the bytes, not the
 * envelope around them, so the helper walks the value instead of pinning a shape.
 */
export function findBytesInMessage(message: unknown): Uint8Array | null {
  const seen = new Set<unknown>();

  const walk = (value: unknown, depth: number): Uint8Array | null => {
    if (depth > 6 || value === null || typeof value !== 'object' || seen.has(value)) {
      return null;
    }
    seen.add(value);

    if (value instanceof Uint8Array) {
      return value;
    }

    if (Array.isArray(value)) {
      for (const entry of value) {
        const found = walk(entry, depth + 1);
        if (found !== null) return found;
      }
      return null;
    }

    for (const entry of Object.values(value as Record<string, unknown>)) {
      const found = walk(entry, depth + 1);
      if (found !== null) return found;
    }

    return null;
  };

  return walk(message, 0);
}

/** Every string inside a posted message (used to find the file name). */
export function findStringsInMessage(message: unknown): string[] {
  const found: string[] = [];
  const seen = new Set<unknown>();

  const walk = (value: unknown, depth: number): void => {
    if (depth > 6) return;

    if (typeof value === 'string') {
      found.push(value);
      return;
    }

    if (value === null || typeof value !== 'object' || seen.has(value)) {
      return;
    }
    seen.add(value);

    if (Array.isArray(value)) {
      for (const entry of value) {
        walk(entry, depth + 1);
      }
      return;
    }

    for (const entry of Object.values(value as Record<string, unknown>)) {
      walk(entry, depth + 1);
    }
  };

  walk(message, 0);
  return found;
}
