import { renderHook } from '@testing-library/react';
import type { ReactElement, ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ReviewDraft } from './draft';
import {
  ReviewServicesProvider,
  createBrowserReviewServices,
  getBrowserReviewServices,
  useReviewServices,
  type ReviewServices,
} from './services';
import type { ReviewStore } from './store';

const NOW = '2026-12-06T05:00:00.000Z';

function createFakeStore(): ReviewStore {
  return {
    listRunReviews: async () => [],
    saveRunReview: async () => undefined,
    listStrengthReviews: async () => [],
    saveStrengthReview: async () => undefined,
    listFollowUps: async () => [],
    saveFollowUp: async () => undefined,
    listDrafts: async (): Promise<ReviewDraft[]> => [],
    saveDraft: async () => undefined,
    deleteDraft: async () => undefined,
    listPlans: async () => [],
    listActivities: async () => [],
  };
}

const SERVICES: ReviewServices = {
  store: createFakeStore(),
  now: () => NOW,
  timeZone: 'Asia/Jakarta',
};

function wrapper({ children }: { children: ReactNode }): ReactElement {
  return <ReviewServicesProvider value={SERVICES}>{children}</ReviewServicesProvider>;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe('ReviewServicesProvider / useReviewServices (REQ-F01-1)', () => {
  it('AC-F01-1: supplies the injected store, clock and zone', () => {
    const { result } = renderHook(() => useReviewServices(), { wrapper });

    expect(result.current).toBe(SERVICES);
    expect(result.current.now()).toBe(NOW);
    expect(result.current.timeZone).toBe('Asia/Jakarta');
  });

  it('AC-F01-1: a missing provider throws instead of falling back to a real database', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    expect(() => renderHook(() => useReviewServices())).toThrow(
      /useReviewServices must be used inside a ReviewServicesProvider/,
    );

    consoleError.mockRestore();
  });
});

describe('browser review wiring (REQ-F01-1)', () => {
  it('AC-F01-1: every call builds a fresh, complete service object', () => {
    const first = createBrowserReviewServices();
    const second = createBrowserReviewServices();

    expect(first).not.toBe(second);
    expect(first.timeZone).not.toBe('');
    expect(first.store).toHaveProperty('listDrafts');
    expect(first.store).toHaveProperty('listRunReviews');
    expect(first.store).toHaveProperty('listStrengthReviews');
    expect(first.store).toHaveProperty('listFollowUps');
    expect(first.store).toHaveProperty('listPlans');
    expect(first.store).toHaveProperty('listActivities');
    expect(typeof first.now()).toBe('string');
  });

  it('AC-F01-1: the app-session wiring is a lazy singleton', () => {
    expect(getBrowserReviewServices()).toBe(getBrowserReviewServices());
  });
});
