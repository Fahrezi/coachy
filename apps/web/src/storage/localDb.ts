import { createLocalAdapter, type LocalAdapterOptions, type StorageAdapter } from '@coach/storage';

import { createActivityStore, type ActivityStore } from '../import/activityStore';

/**
 * The browser-local `StorageAdapter` for the app-wide `AppServices` seam (DR-110 A).
 *
 * Options are a passthrough only (a test or a probe may inject a database name or an IDB factory);
 * the default clock is the browser wall clock, built lazily so importing the module opens no
 * database.
 */
export function createBrowserAdapter(options?: LocalAdapterOptions): StorageAdapter {
  return createLocalAdapter({ now: () => new Date().toISOString(), ...options });
}

/**
 * The real, browser-local `ActivityStore` (REQ-F01-8).
 *
 * The adapter is built here, not at module import time, and the provider (F03) is the only caller:
 * a module-level database would open IndexedDB on any page that imports the tree, and tests cannot
 * substitute a fake. `now` is injected as a function so every adapter write stamps a fresh instant.
 */
export function createBrowserActivityStore(): ActivityStore {
  const adapter = createLocalAdapter({ now: () => new Date().toISOString() });
  return createActivityStore(adapter);
}
