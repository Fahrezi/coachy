import { useCallback, useEffect, useRef, useState, type DependencyList } from 'react';

import { useAppServices, type AppServices } from './services';

/**
 * The cancellation-safe resource hook that replaces TanStack Query (DR-108 B, DR-110 A).
 *
 * Transitions: `loading` on mount and on every `reload()` / dependency change, then `ready`,
 * `empty` (a `null`/`undefined` or zero-length array result) or `error`. The loader receives the
 * injected `AppServices`, so no component builds a clock, a zone or an adapter itself.
 *
 * Cancellation: a late resolve or rejection after unmount or after the dependencies changed is
 * dropped — no state is written after cleanup. Nothing is logged and no rejection escapes.
 */
export type ResourceStatus = 'loading' | 'ready' | 'empty' | 'error';

export interface Resource<T> {
  readonly status: ResourceStatus;
  readonly data: T | null;
  readonly error: Error | null;
  readonly reload: () => void;
}

type ResourceState<T> = Pick<Resource<T>, 'status' | 'data' | 'error'>;

const LOADING_STATE: ResourceState<never> = Object.freeze({
  status: 'loading',
  data: null,
  error: null,
});

function isEmptyValue(value: unknown): boolean {
  if (value === null || value === undefined) {
    return true;
  }

  return Array.isArray(value) && value.length === 0;
}

function toError(caught: unknown): Error {
  return caught instanceof Error ? caught : new Error('resource load failed');
}

/**
 * Run `load` and expose its lifecycle. `deps` are the caller's triggers; the loader identity is
 * read through a ref so a fresh inline function does not re-run the effect on every render.
 */
export function useResource<T>(
  load: (services: AppServices) => Promise<T>,
  deps: DependencyList,
): Resource<T> {
  const services = useAppServices();
  const loadRef = useRef(load);
  loadRef.current = load;
  const [reloadKey, setReloadKey] = useState(0);
  const [state, setState] = useState<ResourceState<T>>(LOADING_STATE);

  useEffect(() => {
    let cancelled = false;

    setState(LOADING_STATE);

    void (async () => {
      try {
        const data = await loadRef.current(services);

        if (cancelled) {
          return;
        }

        setState(
          isEmptyValue(data)
            ? { status: 'empty', data, error: null }
            : { status: 'ready', data, error: null },
        );
      } catch (caught) {
        if (cancelled) {
          return;
        }

        setState({ status: 'error', data: null, error: toError(caught) });
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [services, reloadKey, ...deps]);

  const reload = useCallback(() => {
    setReloadKey((key) => key + 1);
  }, []);

  return { status: state.status, data: state.data, error: state.error, reload };
}
