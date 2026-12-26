import { useEffect, useId, useRef, useState, type ReactElement } from 'react';

import { useOptionalAppServices, type AppServices } from '../app/services';
import { ErrorLine } from '../ui/states';
import { UI_TRANSLATION_EN } from '../ui/translation';
import { downloadIcsText } from './downloadIcs';
import { loadPlanIcs } from './planIcsExport';

/**
 * The one calendar download control mounted on `/plan` (ready view) and in the Calendar
 * section of `/settings` (F02, REQ-F02-1, REQ-F02-4, REQ-F02-6).
 *
 * The component reads only through `AppServices` (the explicit prop wins, otherwise the
 * provider; a missing provider is surfaced as the error state). It owns its own
 * `loading | ready | preparing | saved | no-plan | error` state: `loadPlanIcs` runs on mount so
 * the no-plan hint and disabled button appear honestly, a click re-reads the newest plan and
 * settings and hands the generated file to `downloadIcsText`, and Retry reloads after any
 * failure. Late results after unmount are ignored and a second click while preparing starts no
 * second generation. Every string comes from the one translation file and is rendered as text.
 */
export interface IcsDownloadButtonProps {
  /** Explicit seam for tests; the provider value otherwise. */
  readonly services?: AppServices | null;
}

type IcsStatus = 'loading' | 'ready' | 'preparing' | 'saved' | 'no-plan' | 'error';

export function IcsDownloadButton(props: IcsDownloadButtonProps = {}): ReactElement {
  const context = useOptionalAppServices();
  const resolved = props.services ?? context;
  const text = UI_TRANSLATION_EN.calendar;
  const hintId = useId();
  const [status, setStatus] = useState<IcsStatus>('loading');
  const [reloadKey, setReloadKey] = useState(0);
  const busyRef = useRef(false);
  const mountedRef = useRef(true);
  const operationRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;

    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const operation = operationRef.current + 1;

    operationRef.current = operation;
    busyRef.current = true;
    setStatus('loading');

    if (resolved === null) {
      busyRef.current = false;
      setStatus('error');
      return;
    }

    let cancelled = false;

    void (async () => {
      try {
        const payload = await loadPlanIcs(resolved);

        if (cancelled || operationRef.current !== operation) {
          return;
        }

        setStatus(payload === null ? 'no-plan' : 'ready');
      } catch {
        if (!cancelled && operationRef.current === operation) {
          setStatus('error');
        }
      } finally {
        if (!cancelled && operationRef.current === operation) {
          busyRef.current = false;
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [resolved, reloadKey]);

  function handleDownload(): void {
    if (resolved === null || busyRef.current) {
      return;
    }

    if (
      status === 'no-plan' ||
      status === 'error' ||
      status === 'loading' ||
      status === 'preparing'
    ) {
      return;
    }

    const operation = operationRef.current + 1;

    operationRef.current = operation;
    busyRef.current = true;
    setStatus('preparing');

    void (async () => {
      try {
        const payload = await loadPlanIcs(resolved);

        if (!mountedRef.current || operationRef.current !== operation) {
          return;
        }

        if (payload === null) {
          setStatus('no-plan');
          return;
        }

        const downloaded = downloadIcsText({
          filename: payload.filename,
          content: payload.content,
        });

        if (!mountedRef.current || operationRef.current !== operation) {
          return;
        }

        setStatus(downloaded ? 'saved' : 'error');
      } catch {
        if (mountedRef.current && operationRef.current === operation) {
          setStatus('error');
        }
      } finally {
        if (operationRef.current === operation) {
          busyRef.current = false;
        }
      }
    })();
  }

  const busy = status === 'loading' || status === 'preparing';
  const disabled = busy || status === 'no-plan' || status === 'error';
  const hint = status === 'no-plan' ? text.noPlan : text.hint;

  return (
    <div className="flex flex-col gap-2">
      <p
        id={hintId}
        className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]"
      >
        {hint}
      </p>
      <button
        type="button"
        onClick={handleDownload}
        disabled={disabled}
        aria-describedby={hintId}
        aria-busy={busy ? true : undefined}
        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] min-h-11 w-full px-3 text-sm font-medium disabled:opacity-60 sm:w-auto dark:bg-[var(--card)]"
      >
        {busy ? text.preparing : text.button}
      </button>
      {status === 'saved' ? (
        <p
          role="status"
          className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]"
        >
          {text.saved}
        </p>
      ) : null}
      {status === 'error' ? (
        <ErrorLine
          onRetry={() => {
            setReloadKey((key) => key + 1);
          }}
          text={text.error}
          retryLabel={text.retry}
        />
      ) : null}
    </div>
  );
}
