import { useCallback, useEffect, useState } from 'react';

import type { AppServices } from '../app/services';
import { loadDashboardSnapshot, type DashboardSnapshot } from './snapshot';

/**
 * The Home / Advice data hook (REQ-F03-3).
 *
 * Loads the snapshot once per screen load (runEngine + read), exposes `loading` / `ready` /
 * `error` with a `reload`, and runs again — and only — when an activity write is observed through
 * `adapter.onChange`. No timer, no polling, no network. A late resolve after unmount is dropped,
 * so no state is written after cleanup and nothing is logged.
 */
export type DashboardStatus = 'loading' | 'ready' | 'error';

export interface DashboardState {
  readonly status: DashboardStatus;
  readonly snapshot: DashboardSnapshot | null;
  readonly reload: () => void;
}

export function useDashboard(services: AppServices): DashboardState {
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState<{
    readonly status: DashboardStatus;
    readonly snapshot: DashboardSnapshot | null;
  }>({ status: 'loading', snapshot: null });

  useEffect(() => {
    let cancelled = false;

    // The loading line is for the first load and after an error only: a reload keeps the last
    // snapshot on screen, so an action's notice and the list never flash away between loads.
    setState((previous) =>
      previous.snapshot === null ? { status: 'loading', snapshot: null } : previous,
    );

    void (async () => {
      try {
        const snapshot = await loadDashboardSnapshot(services);

        if (!cancelled) {
          setState({ status: 'ready', snapshot });
        }
      } catch {
        if (!cancelled) {
          setState({ status: 'error', snapshot: null });
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [services, reloadKey]);

  useEffect(() => {
    let unsubscribe: () => void;

    try {
      unsubscribe = services.adapter.onChange((change) => {
        if (change.collection === 'activities' && change.type === 'write') {
          setReloadKey((key) => key + 1);
        }
      });
    } catch {
      // An adapter without change notifications simply never re-runs on its own.
      return;
    }

    return () => {
      unsubscribe();
    };
  }, [services]);

  const reload = useCallback(() => {
    setReloadKey((key) => key + 1);
  }, []);

  return { status: state.status, snapshot: state.snapshot, reload };
}
