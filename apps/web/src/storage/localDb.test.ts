import { describe, expect, it } from 'vitest';

import { createBrowserActivityStore } from './localDb';

describe('createBrowserActivityStore', () => {
  it('builds the real store lazily, without opening a database', () => {
    // jsdom has no IndexedDB: a module-level adapter would already have thrown here.
    const store = createBrowserActivityStore();

    expect(typeof store.listActivities).toBe('function');
    expect(typeof store.saveActivity).toBe('function');
    expect(typeof store.listPlans).toBe('function');
  });

  it('returns a fresh store per call', () => {
    expect(createBrowserActivityStore()).not.toBe(createBrowserActivityStore());
  });
});
