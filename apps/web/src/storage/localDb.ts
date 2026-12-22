import { createLocalAdapter } from '@coach/storage';

import { createActivityStore, type ActivityStore } from '../import/activityStore';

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
