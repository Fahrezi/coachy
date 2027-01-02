import { useEffect, useRef, useState, type ReactElement } from 'react';

import type { DemoDataCounts } from '@coach/shared';
import { COLLECTION_NAMES } from '@coach/storage';

import { getBrowserAppServices, useOptionalAppServices, type AppServices } from '../app/services';
import { Button } from '../components/ui/button';
import { UI_TRANSLATION_EN, formatUiText } from '../ui/translation';
import { hasExistingData, loadDemoData } from './loadDemoData';

/**
 * The "Demo data" Settings section and its "Load demo data" button (F02; REQ-F02-1, REQ-F02-2,
 * REQ-F02-5, REQ-F02-6, REQ-F02-8, REQ-F02-9).
 *
 * It ships in the production build: there is no development-only gate, and the owner loads the
 * sample in the installed app. The whole feature lives in this directory; removing the directory
 * together with the one import line, the one mount line in `SettingsPage.tsx` and the eight
 * `settings.demoData*` translation keys removes it completely.
 *
 * Behaviour: the first click asks `hasExistingData`. An empty store loads at once; a store that
 * already holds a record only reveals the confirmation ("Load anyway" / "Cancel") and nothing is
 * written until the second click. Nothing is ever deleted. While a read or a write is running the
 * buttons are disabled and the status line reports progress; after success the counts stay
 * visible; any failure shows one fixed error line and nothing is logged. Every string comes from
 * the one Phase 9 translation file and every value is rendered as React text.
 */
export interface LoadDemoDataButtonProps {
  /**
   * Injected app services (tests), or `null` while a page is still resolving them; the provider
   * value, else the browser wiring, is the default (the Settings page pattern, DR-110 A).
   */
  readonly services?: AppServices | null;
  /** Development-only reset control; Settings passes its build-time DEV flag. */
  readonly devTools?: boolean;
}

type LoadStatus =
  | { readonly status: 'idle' }
  | { readonly status: 'checking' }
  | { readonly status: 'confirm' }
  | { readonly status: 'loading'; readonly confirmed: boolean }
  | { readonly status: 'success'; readonly counts: DemoDataCounts }
  | { readonly status: 'error' };

type ResetStatus =
  | { readonly status: 'idle' }
  | { readonly status: 'confirm' }
  | { readonly status: 'resetting' }
  | { readonly status: 'success' }
  | { readonly status: 'error' };

const BUTTON_CLASS = 'w-full sm:w-auto';
const RESET_BUTTON = 'Reset demo plan';
const RESET_CONFIRM =
  'Reset the demo plan? This deletes all local data on this device and reloads the 12-week sample.';
const RESET_CONFIRM_BUTTON = 'Yes, reset demo plan';
const RESET_CANCEL_BUTTON = 'Cancel reset';
const RESET_SUCCESS = 'Demo plan reset.';
const RESET_ERROR = 'The demo plan could not be reset. Try again.';

export default function LoadDemoDataButton(props: LoadDemoDataButtonProps = {}): ReactElement {
  const text = UI_TRANSLATION_EN.settings;
  const context = useOptionalAppServices();
  const provided = props.services ?? context;
  const devTools = props.devTools === true;
  const [browser, setBrowser] = useState<AppServices | null>(null);
  const [state, setState] = useState<LoadStatus>({ status: 'idle' });
  const [resetState, setResetState] = useState<ResetStatus>({ status: 'idle' });
  const mountedRef = useRef(true);
  const busyRef = useRef(false);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  // The browser wiring is built on demand, never in the render body (DR-110 A).
  useEffect(() => {
    if (provided !== null) {
      return;
    }

    setBrowser(getBrowserAppServices());
  }, [provided]);

  const services = provided ?? browser;
  const busy =
    state.status === 'checking' ||
    state.status === 'loading' ||
    resetState.status === 'resetting';
  const confirmShown =
    state.status === 'confirm' || (state.status === 'loading' && state.confirmed);
  const resetConfirmShown =
    resetState.status === 'confirm' || resetState.status === 'resetting';

  async function handleLoad(): Promise<void> {
    if (services === null || busyRef.current) {
      return;
    }

    busyRef.current = true;
    setState({ status: 'checking' });

    try {
      const existing = await hasExistingData(services);

      if (!mountedRef.current) {
        return;
      }

      if (existing) {
        setState({ status: 'confirm' });
        return;
      }

      await writeDataset(services);
    } catch {
      if (mountedRef.current) {
        setState({ status: 'error' });
      }
    } finally {
      busyRef.current = false;
    }
  }

  async function handleConfirm(): Promise<void> {
    if (services === null || busyRef.current) {
      return;
    }

    busyRef.current = true;
    setState({ status: 'loading', confirmed: true });

    try {
      await writeDataset(services);
    } catch {
      if (mountedRef.current) {
        setState({ status: 'error' });
      }
    } finally {
      busyRef.current = false;
    }
  }

  async function writeDataset(target: AppServices): Promise<void> {
    setState({ status: 'loading', confirmed: false });
    const counts = await loadDemoData(target);

    if (!mountedRef.current) {
      return;
    }

    setState({ status: 'success', counts });
  }

  function handleCancel(): void {
    if (busyRef.current) {
      return;
    }

    setState({ status: 'idle' });
  }

  function handleResetRequest(): void {
    if (services === null || busyRef.current) {
      return;
    }

    setResetState({ status: 'confirm' });
  }

  async function handleResetConfirm(): Promise<void> {
    if (services === null || busyRef.current) {
      return;
    }

    busyRef.current = true;
    setResetState({ status: 'resetting' });

    try {
      await clearLocalData(services);

      const counts = await loadDemoData(services);

      if (!mountedRef.current) {
        return;
      }

      setState({ status: 'success', counts });
      setResetState({ status: 'success' });
    } catch {
      if (mountedRef.current) {
        setResetState({ status: 'error' });
      }
    } finally {
      busyRef.current = false;
    }
  }

  function handleResetCancel(): void {
    if (busyRef.current) {
      return;
    }

    setResetState({ status: 'idle' });
  }

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-lg font-semibold text-[var(--foreground)]">{text.demoDataHeading}</h2>
      <p className="text-base text-[var(--muted-foreground)]">{text.demoDataIntro}</p>
      {resetConfirmShown ? (
        <div className="flex flex-col gap-2">
          <p role="alert" className="text-base text-[var(--warning)]">
            {RESET_CONFIRM}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => void handleResetConfirm()}
              disabled={busy}
              aria-busy={resetState.status === 'resetting' ? true : undefined}
              className="border-[var(--warning-border)] text-[var(--warning)] hover:bg-[var(--warning-surface)] focus-visible:outline-2 active:opacity-90 disabled:opacity-50"
            >
              {RESET_CONFIRM_BUTTON}
            </Button>
            <Button
              variant="secondary"
              onClick={handleResetCancel}
              disabled={busy}
              className="focus-visible:outline-2 active:opacity-90 disabled:opacity-50"
            >
              {RESET_CANCEL_BUTTON}
            </Button>
          </div>
        </div>
      ) : confirmShown ? (
        <div className="flex flex-col gap-2">
          <p role="alert" className="text-base text-[var(--warning)]">
            {text.demoDataConfirm}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => void handleConfirm()}
              disabled={busy}
              aria-busy={busy ? true : undefined}
              className="border-[var(--warning-border)] text-[var(--warning)] hover:bg-[var(--warning-surface)] focus-visible:outline-2 active:opacity-90 disabled:opacity-50"
            >
              {text.demoDataConfirmButton}
            </Button>
            <Button
              variant="secondary"
              onClick={handleCancel}
              disabled={busy}
              className="focus-visible:outline-2 active:opacity-90 disabled:opacity-50"
            >
              {text.demoDataCancel}
            </Button>
          </div>
        </div>
      ) : (
        <Button
          variant="secondary"
          onClick={() => void handleLoad()}
          disabled={services === null || busy}
          aria-busy={busy ? true : undefined}
          className={`${BUTTON_CLASS} focus-visible:outline-2 active:opacity-90 disabled:opacity-50`}
        >
          {text.demoDataButton}
        </Button>
      )}
      {devTools && !resetConfirmShown && !confirmShown ? (
        <div className="flex flex-col gap-2 border-t border-[var(--border)] pt-2">
          <Button
            variant="secondary"
            onClick={handleResetRequest}
            disabled={services === null || busy}
            className={`${BUTTON_CLASS} focus-visible:outline-2 active:opacity-90 disabled:opacity-50`}
          >
            {RESET_BUTTON}
          </Button>
          <p role="status" aria-live="polite" className="text-base text-[var(--muted-foreground)]">
            {resetState.status === 'success' ? RESET_SUCCESS : ''}
          </p>
          {resetState.status === 'error' ? (
            <p role="alert" className="text-base text-[var(--danger)]">
              {RESET_ERROR}
            </p>
          ) : null}
        </div>
      ) : null}
      <p role="status" aria-live="polite" className="text-base text-[var(--muted-foreground)]">
        {busy
          ? UI_TRANSLATION_EN.states.loading
          : state.status === 'success'
            ? formatUiText(text.demoDataStatus, {
                weeks: String(state.counts.planWeeks),
                activities: String(state.counts.activities),
                runReviews: String(state.counts.runReviews),
                strengthSessions: String(state.counts.strengthSessions),
              })
            : ''}
      </p>
      {state.status === 'error' ? (
        <p role="alert" className="text-base text-[var(--danger)]">
          {text.demoDataError}
        </p>
      ) : null}
    </section>
  );
}

async function clearLocalData(services: AppServices): Promise<void> {
  for (const collection of COLLECTION_NAMES) {
    const records = await services.adapter.list(collection, { includeDeleted: true });

    for (const record of records) {
      if (record.deletedAt !== null) {
        continue;
      }

      await services.adapter.delete(collection, record.id);
    }
  }
}
