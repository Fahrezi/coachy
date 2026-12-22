import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { ActivityStore } from './activityStore';
import {
  createBrowserImportServices,
  ImportServicesProvider,
  useImportServices,
  type ImportServices,
} from './services';

const STORE: ActivityStore = {
  listActivities: () => Promise.resolve([]),
  saveActivity: () => Promise.resolve(),
  listPlans: () => Promise.resolve([]),
};

function makeServices(overrides: Partial<ImportServices> = {}): ImportServices {
  return {
    store: STORE,
    parseFile: () => Promise.reject(new Error('unused')),
    now: () => '2026-01-05T00:00:00.000Z',
    timeZone: 'Asia/Jakarta',
    ...overrides,
  };
}

describe('ImportServices context', () => {
  it('hands the injected services to a consumer unchanged', () => {
    const value = makeServices();
    const { result } = renderHook(() => useImportServices(), {
      wrapper: ({ children }) => (
        <ImportServicesProvider value={value}>{children}</ImportServicesProvider>
      ),
    });

    expect(result.current).toBe(value);
  });

  it('fails closed without a provider instead of building a worker or an adapter', () => {
    // React logs a thrown render error; the assertion is on the failure itself.
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    try {
      expect(() =>
        renderHook(() => useImportServices(), {
          wrapper: ({ children }) => <>{children}</>,
        }),
      ).toThrow(/ImportServicesProvider/);
    } finally {
      consoleError.mockRestore();
    }
  });
});

describe('createBrowserImportServices', () => {
  it('builds the real store seam, the worker parser, a UTC clock and an IANA zone', () => {
    const services = createBrowserImportServices();

    expect(typeof services.store.listActivities).toBe('function');
    expect(typeof services.store.saveActivity).toBe('function');
    expect(typeof services.store.listPlans).toBe('function');
    expect(typeof services.parseFile).toBe('function');
    expect(services.now()).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    expect(services.timeZone.length).toBeGreaterThan(0);
  });
});
