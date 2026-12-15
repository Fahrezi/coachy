/**
 * F04 probe clock: a deterministic replacement for the 5 s health timeout.
 *
 * `installClock({ minDelay })` intercepts `setTimeout` for delays >= minDelay
 * (0 = all timers, 1000 = only the health timeout) and records every timer so
 * the tests can assert the exact delay (5000 ms, REQ-F04-3), fire it on demand
 * and prove it is cleared on every path (no timer leak).
 */
export function installClock({ minDelay = 0 } = {}) {
  const realSetTimeout = globalThis.setTimeout;
  const realClearTimeout = globalThis.clearTimeout;
  const entries = new Map();
  let nextHandle = 900_000;

  globalThis.setTimeout = function patchedSetTimeout(fn, delay, ...args) {
    const ms = Number(delay) || 0;
    if (ms < minDelay) {
      return realSetTimeout(fn, ms, ...args);
    }
    const handle = nextHandle;
    nextHandle += 1;
    entries.set(handle, { handle, fn, delay: ms, args, fired: false, cleared: false });
    return handle;
  };

  globalThis.clearTimeout = function patchedClearTimeout(handle) {
    if (entries.has(handle)) {
      entries.get(handle).cleared = true;
      return;
    }
    return realClearTimeout(handle);
  };

  return {
    real: { setTimeout: realSetTimeout, clearTimeout: realClearTimeout },
    entries,
    list() {
      return [...entries.values()];
    },
    delays() {
      return [...entries.values()].map((entry) => entry.delay);
    },
    fireAll() {
      for (const entry of entries.values()) {
        if (!entry.cleared && !entry.fired) {
          entry.fired = true;
          entry.fn(...entry.args);
        }
      }
    },
    summary() {
      const list = [...entries.values()];
      return {
        created: list.length,
        cleared: list.filter((entry) => entry.cleared).length,
        fired: list.filter((entry) => entry.fired).length,
        delays: list.map((entry) => entry.delay),
        leaked: list.filter((entry) => !entry.cleared && !entry.fired).length,
      };
    },
    restore() {
      globalThis.setTimeout = realSetTimeout;
      globalThis.clearTimeout = realClearTimeout;
    },
  };
}
