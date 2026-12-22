/**
 * Persistent-storage request for the local-only data layer (build plan Phase 4,
 * `DR-67`).
 *
 * The app keeps every record on this device; `navigator.storage.persist()` asks
 * the browser to protect that data from eviction under storage pressure. The
 * answer is advisory, so the caller only needs the three-way outcome to decide
 * whether to warn the user.
 *
 * This module is the **only** `navigator.storage` consumer in `apps/web` and it
 * never throws, never logs, and reads no user data — it only asks for a
 * permission and reports the answer.
 */
export type PersistResult = 'granted' | 'denied' | 'unavailable';

/** The single member this helper needs; kept narrow so tests can inject a double. */
type PersistManager = Pick<StorageManager, 'persist'>;

/**
 * Read `navigator.storage` if it exists. jsdom and some embedded browsers have
 * no `navigator`/`navigator.storage` at all, which is `'unavailable'`, not an
 * error.
 */
function defaultManager(): PersistManager | undefined {
  if (typeof navigator === 'undefined') {
    return undefined;
  }
  const storage: PersistManager | undefined = navigator.storage;
  return storage;
}

/**
 * Ask the browser for persistent storage and map the answer:
 * `persist()` → `true` ⇒ `'granted'`; `false`/`undefined` ⇒ `'denied'`; a
 * missing manager, a missing `persist`, a synchronous throw or a rejected
 * promise ⇒ `'unavailable'` (never a throw, never a retry).
 *
 * `persist` is invoked with the manager as `this`, because browsers throw an
 * "illegal invocation" error for a detached `StorageManager.persist`.
 */
export async function requestPersistentStorage(manager?: PersistManager): Promise<PersistResult> {
  const candidate = manager ?? defaultManager();
  if (candidate === undefined) {
    return 'unavailable';
  }

  const persist = candidate.persist;
  if (typeof persist !== 'function') {
    return 'unavailable';
  }

  try {
    const granted: unknown = await persist.call(candidate);
    return granted === true ? 'granted' : 'denied';
  } catch {
    return 'unavailable';
  }
}
