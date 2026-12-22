import { createContext, useContext, type ReactElement, type ReactNode } from 'react';

import { createLocalAdapter } from '@coach/storage';

import { createReviewStore, type ReviewStore } from './store';

/**
 * The review services seam (REQ-F01-1, DR-86).
 *
 * Every review component reads its store, its clock and its timezone from this context and never
 * constructs one itself — that is what makes the review screens testable with a fake store and a
 * fixed clock. A missing provider is a wiring error and **throws**: a silent fallback would build
 * a real database inside a component.
 *
 * The browser wiring is built on demand, never at module import time, so importing a page that
 * mentions reviews does not open the local database.
 */
export interface ReviewServices {
  /** Local review database (the Phase 5 adapter under the hood). */
  store: ReviewStore;
  /** The clock: a UTC ISO-8601 instant with milliseconds. */
  now: () => string;
  /** The IANA zone used for the pending window and the session dates. */
  timeZone: string;
}

const ReviewServicesContext = createContext<ReviewServices | null>(null);

export function ReviewServicesProvider(props: {
  value: ReviewServices;
  children: ReactNode;
}): ReactElement {
  return (
    <ReviewServicesContext.Provider value={props.value}>
      {props.children}
    </ReviewServicesContext.Provider>
  );
}

/** The injected services; throws when there is no provider (never a silent fallback). */
export function useReviewServices(): ReviewServices {
  const services = useContext(ReviewServicesContext);

  if (services === null) {
    throw new Error('useReviewServices must be used inside a ReviewServicesProvider');
  }

  return services;
}

/**
 * The provider's value, or `null` when there is none.
 *
 * This is not a fallback: it exists so a component that also accepts an explicit `services` prop
 * can stay hook-order-stable, and it still refuses to build a store. A component that needs the
 * seam and gets neither throws.
 */
export function useOptionalReviewServices(): ReviewServices | null {
  return useContext(ReviewServicesContext);
}

let browserServices: ReviewServices | null = null;

/**
 * The real wiring: the local adapter, the wall clock and the runtime timezone.
 *
 * Called on demand by the composition root (the Home card today, `/reviews` from F02), never at
 * module import time. The runtime zone is the recorded default until a settings record supplies
 * `settings.timezone` (DR-75 item 6).
 */
export function createBrowserReviewServices(): ReviewServices {
  const adapter = createLocalAdapter({ now: () => new Date().toISOString() });

  return {
    store: createReviewStore(adapter),
    now: () => new Date().toISOString(),
    timeZone: runtimeTimeZone(),
  };
}

/** One instance per app session (the store owns one database connection). */
export function getBrowserReviewServices(): ReviewServices {
  browserServices ??= createBrowserReviewServices();

  return browserServices;
}

function runtimeTimeZone(): string {
  const zone: unknown = Intl.DateTimeFormat().resolvedOptions().timeZone;

  return typeof zone === 'string' && zone !== '' ? zone : 'UTC';
}
