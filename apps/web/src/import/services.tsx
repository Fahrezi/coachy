import { createContext, useContext, type ReactElement, type ReactNode } from 'react';

import { createBrowserActivityStore } from '../storage/localDb';
import type { ActivityStore } from './activityStore';
import { createWorkerParseFile, type ParseFile } from './workerClient';

/**
 * The import services seam (REQ-F03-3, DR-74 §C).
 *
 * Every import component reads its store, its parser, its clock and its timezone from this
 * context and never constructs one itself. That is what makes the UI testable without a real
 * `Worker` or IndexedDB: a test injects a fake `ActivityStore`, a fake `ParseFile` and a fixed
 * clock, and the same components run unchanged in the browser.
 */
export interface ImportServices {
  /** Local activity database (the Phase 5 adapter under the hood). */
  store: ActivityStore;
  /** Parse one uploaded file off the main thread. */
  parseFile: ParseFile;
  /** The clock: a UTC ISO-8601 instant with milliseconds. */
  now: () => string;
  /** The IANA zone used for `localDate` and for the preview's `datetime-local` field. */
  timeZone: string;
}

const ImportServicesContext = createContext<ImportServices | null>(null);

export function ImportServicesProvider(props: {
  value: ImportServices;
  children: ReactNode;
}): ReactElement {
  return (
    <ImportServicesContext.Provider value={props.value}>
      {props.children}
    </ImportServicesContext.Provider>
  );
}

/**
 * The injected services. A missing provider is a wiring error, not a silent fallback: falling back
 * would construct a worker and an IndexedDB adapter inside a component (REQ-F03-3).
 */
export function useImportServices(): ImportServices {
  const services = useContext(ImportServicesContext);

  if (services === null) {
    throw new Error('useImportServices must be used inside an ImportServicesProvider');
  }

  return services;
}

let browserServices: ImportServices | null = null;

/**
 * The real wiring for the `/plan` route: the browser activity store, the one-shot worker parser,
 * the wall clock and the runtime timezone.
 *
 * Built on demand, never at module import time, so importing the route tree does not open a
 * database. DR-75 item 6 puts `settings.timezone` first once settings exist; until a settings
 * record is read by the shell, the runtime zone is the recorded default.
 */
export function createBrowserImportServices(): ImportServices {
  return {
    store: createBrowserActivityStore(),
    parseFile: createWorkerParseFile(),
    now: () => new Date().toISOString(),
    timeZone: runtimeTimeZone(),
  };
}

/** One instance per app session (the store owns a Dexie connection). */
export function getBrowserImportServices(): ImportServices {
  browserServices ??= createBrowserImportServices();

  return browserServices;
}

function runtimeTimeZone(): string {
  const zone: unknown = Intl.DateTimeFormat().resolvedOptions().timeZone;

  return typeof zone === 'string' && zone !== '' ? zone : 'UTC';
}
