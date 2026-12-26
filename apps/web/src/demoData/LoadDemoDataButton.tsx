import { useEffect, useRef, useState, type ReactElement } from 'react';

import type { DemoDataCounts } from '@coach/shared';

import { getBrowserAppServices, useOptionalAppServices, type AppServices } from '../app/services';
import { LoadingLine } from '../ui/states';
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
}

type LoadStatus =
  | { readonly status: 'idle' }
  | { readonly status: 'checking' }
  | { readonly status: 'confirm' }
  | { readonly status: 'loading'; readonly confirmed: boolean }
  | { readonly status: 'success'; readonly counts: DemoDataCounts }
  | { readonly status: 'error' };

const BUTTON_CLASS =
  'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] min-h-11 px-3 text-sm font-medium disabled:opacity-60 dark:bg-[var(--card)]';

export default function LoadDemoDataButton(props: LoadDemoDataButtonProps = {}): ReactElement {
  const text = UI_TRANSLATION_EN.settings;
  const context = useOptionalAppServices();
  const provided = props.services ?? context;
  const [browser, setBrowser] = useState<AppServices | null>(null);
  const [state, setState] = useState<LoadStatus>({ status: 'idle' });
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
  const busy = state.status === 'checking' || state.status === 'loading';
  const confirmShown =
    state.status === 'confirm' || (state.status === 'loading' && state.confirmed);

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

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-lg font-semibold text-[var(--foreground)] dark:text-[var(--foreground)]">
        {text.demoDataHeading}
      </h2>
      <p className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
        {text.demoDataIntro}
      </p>
      {confirmShown ? (
        <div className="flex flex-col gap-2">
          <p role="alert" className="text-base text-[var(--warning)] text-[var(--warning)]">
            {text.demoDataConfirm}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleConfirm()}
              disabled={busy}
              aria-busy={busy ? true : undefined}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] min-h-11 border border-[var(--warning-border)] px-3 text-sm font-medium text-[var(--warning)] hover:bg-[var(--warning-surface)] disabled:opacity-60 dark:border-[var(--warning-border)] dark:bg-[var(--card)] text-[var(--warning)]"
            >
              {text.demoDataConfirmButton}
            </button>
            <button type="button" onClick={handleCancel} disabled={busy} className={BUTTON_CLASS}>
              {text.demoDataCancel}
            </button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => void handleLoad()}
          disabled={services === null || busy}
          aria-busy={busy ? true : undefined}
          className={`${BUTTON_CLASS} w-full sm:w-auto`}
        >
          {text.demoDataButton}
        </button>
      )}
      {busy ? <LoadingLine /> : null}
      {state.status === 'success' ? (
        <p
          role="status"
          className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]"
        >
          {formatUiText(text.demoDataStatus, {
            weeks: String(state.counts.planWeeks),
            activities: String(state.counts.activities),
            runReviews: String(state.counts.runReviews),
            strengthSessions: String(state.counts.strengthSessions),
          })}
        </p>
      ) : null}
      {state.status === 'error' ? (
        <p role="alert" className="text-base text-[var(--warning)] text-[var(--warning)]">
          {text.demoDataError}
        </p>
      ) : null}
    </section>
  );
}
