import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import type { StorageAdapter } from '@coach/storage';

import { createBrowserAdapter } from '../storage/localDb';
import type { DistanceUnits } from '../ui/formatters';

/**
 * The app-wide services seam (DR-86, DR-110 A).
 *
 * Every Phase 9 screen reads its storage adapter, its clock, its timezone and its distance units
 * from this context and never constructs one in a render body. A missing provider is a wiring
 * error and throws: a silent fallback would build a real database inside a component.
 *
 * `createBrowserAppServices` / `getBrowserAppServices` build the browser wiring on demand, never
 * at module import time, so importing the route tree opens no IndexedDB database.
 */
export interface AppServices {
  /** Local database adapter (`@coach/storage`; `LocalAdapter` in the browser). */
  adapter: StorageAdapter;
  /** The only clock the UI reads: a UTC ISO-8601 instant with milliseconds. */
  now: () => string;
  /** IANA zone from `UserSettings.timezone` (fallback: the resolved local zone). */
  timeZone: string;
  /** Distance display units from `UserSettings.units`; optional for injected test doubles. */
  readonly units?: DistanceUnits;
}

const AppServicesContext = createContext<AppServices | null>(null);

export function AppServicesProvider({
  services,
  children,
}: {
  services: AppServices;
  children: ReactNode;
}): ReactElement {
  return <AppServicesContext.Provider value={services}>{children}</AppServicesContext.Provider>;
}

/** The injected services; throws when there is no provider (never a silent fallback). */
export function useAppServices(): AppServices {
  const services = useContext(AppServicesContext);

  if (services === null) {
    throw new Error('useAppServices must be used inside an AppServicesProvider');
  }

  return services;
}

/**
 * The provider's value, or `null` when there is none.
 *
 * Used by a page that accepts an explicit `services` prop and stays hook-order-stable; it never
 * builds a store of its own.
 */
export function useOptionalAppServices(): AppServices | null {
  return useContext(AppServicesContext);
}

/** The display units from `AppServices`; `metric` when no provider or units are present. */
export function useDistanceUnits(): DistanceUnits {
  const services = useContext(AppServicesContext);

  return services?.units ?? 'metric';
}

let browserServices: AppServices | null = null;
let browserTimeZone: string | null = null;
let browserUnits: DistanceUnits = 'metric';

/**
 * The real browser wiring: the local adapter, the wall clock and the runtime timezone.
 *
 * The clock function is built here, never read in a render body. The timezone falls back to the
 * resolved local zone and the units to metric until a stored `UserSettings` record is applied by
 * the Settings screen through `setBrowserAppServicesTimeZone` / `setBrowserAppServicesUnits`.
 */
export function createBrowserAppServices(): AppServices {
  const fallbackTimeZone = runtimeTimeZone();
  const adapter = createBrowserAdapter();

  return {
    adapter,
    now: () => new Date().toISOString(),
    get timeZone(): string {
      return browserTimeZone ?? fallbackTimeZone;
    },
    get units(): DistanceUnits {
      return browserUnits;
    },
  };
}

/** One instance per app session (the adapter owns one database connection). */
export function getBrowserAppServices(): AppServices {
  browserServices ??= createBrowserAppServices();

  return browserServices;
}

/**
 * Remember a `UserSettings.timezone` for the browser wiring. Called by Settings after a valid
 * settings record is read or saved; tests injecting their own `AppServices` are unaffected.
 */
export function setBrowserAppServicesTimeZone(timeZone: string): void {
  if (typeof timeZone === 'string' && timeZone !== '') {
    browserTimeZone = timeZone;
  }
}

/**
 * Remember a `UserSettings.units` for the browser wiring. Called by Settings after a valid
 * settings record is read or saved; tests injecting their own `AppServices` are unaffected.
 */
export function setBrowserAppServicesUnits(units: DistanceUnits): void {
  if (units === 'metric' || units === 'imperial') {
    browserUnits = units;
  }
}

/**
 * Resolve the provider value for the route tree: the explicit prop in tests, the browser singleton
 * built in an effect otherwise. Renders nothing until wired, so no render body builds a database.
 */
export function AppServicesGate({
  services,
  children,
}: {
  readonly services?: AppServices;
  readonly children: ReactNode;
}): ReactElement | null {
  const context = useOptionalAppServices();
  const provided = services ?? context;
  const [browser, setBrowser] = useState<AppServices | null>(null);

  useEffect(() => {
    if (provided !== null) {
      return;
    }

    setBrowser(getBrowserAppServices());
  }, [provided]);

  const resolved = provided ?? browser;

  if (resolved === null) {
    return null;
  }

  return <AppServicesProvider services={resolved}>{children}</AppServicesProvider>;
}

function runtimeTimeZone(): string {
  const zone: unknown = Intl.DateTimeFormat().resolvedOptions().timeZone;

  return typeof zone === 'string' && zone !== '' ? zone : 'UTC';
}
