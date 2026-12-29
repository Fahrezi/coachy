import { useEffect, useRef, useState, type ChangeEvent, type ReactElement } from 'react';

import {
  createUlid,
  DEFAULT_AI_MONTHLY_CALL_BUDGET,
  toLocalDate,
  userSettingsSchema,
  type UserSettings,
} from '@coach/shared';
import {
  COLLECTION_NAMES,
  ImportValidationError,
  type ExportBlob,
  type ImportResult,
} from '@coach/storage';

import {
  AppServicesProvider,
  getBrowserAppServices,
  setBrowserAppServicesTimeZone,
  setBrowserAppServicesUnits,
  useOptionalAppServices,
  type AppServices,
} from '../app/services';
import { useResource } from '../app/useResource';
import { IcsDownloadButton } from '../calendar/IcsDownloadButton';
import { HealthProbe } from '../components/HealthProbe';
import LoadDemoDataButton from '../demoData/LoadDemoDataButton';
import LoadDemoProfileStub from '../dev/LoadDemoProfileStub';
import { ThemeSelector } from '../components/ThemeToggle';
import { requestPersistentStorage } from '../storage/persist';
import { EmptyLine, ErrorLine, LoadingLine } from '../ui/states';
import { UI_TRANSLATION_EN, formatUiText } from '../ui/translation';

/**
 * The real Settings screen (REQ-F01-7): storage status and where data lives, export, import with
 * counts, two-step delete-all over every collection, units and timezone persisted to the
 * `UserSettings` record, and the one static "AI coach is not part of this build." line.
 *
 * Every string comes from the Phase 9 translation file, every value is rendered as React text, no
 * raw error text is ever shown and nothing is logged. The persistence request keeps its Phase 5
 * behaviour (one request per mount; only a denial renders the banner).
 */
export interface SettingsPageProps {
  /** Injected app services (tests); the provider/browser wiring is the default (DR-110 A). */
  readonly services?: AppServices;
}

const DEFAULT_UNITS = 'metric';
const DEFAULT_SESSION_TIMES = { quality: '05:30', long: '05:00', strength: '18:00' } as const;
/** A fixed instant used only to validate an IANA zone name through the shared date helper. */
const TIMEZONE_PROBE_INSTANT = '2026-01-01T00:00:00.000Z';

type Units = UserSettings['units'];
type SaveStatus = 'idle' | 'loading' | 'success' | 'error';

type ExportStatus =
  | { readonly status: 'idle' }
  | { readonly status: 'loading' }
  | { readonly status: 'success'; readonly filename: string }
  | { readonly status: 'empty' }
  | { readonly status: 'error' };

type ImportStatus =
  | { readonly status: 'idle' }
  | { readonly status: 'loading' }
  | { readonly status: 'success'; readonly result: ImportResult }
  | { readonly status: 'invalid' }
  | { readonly status: 'error' };

type DeleteStatus =
  | { readonly status: 'idle' }
  | { readonly status: 'confirm' }
  | { readonly status: 'loading' }
  | { readonly status: 'success'; readonly count: number }
  | { readonly status: 'empty' }
  | { readonly status: 'error' };

const EXPORT_IDLE: ExportStatus = { status: 'idle' };
const IMPORT_IDLE: ImportStatus = { status: 'idle' };
const DELETE_IDLE: DeleteStatus = { status: 'idle' };

export default function SettingsPage({ services }: SettingsPageProps = {}): ReactElement {
  const context = useOptionalAppServices();
  const provided = services ?? context;
  const browserOwned = provided === null;
  const [browser, setBrowser] = useState<AppServices | null>(null);
  const [persistenceDenied, setPersistenceDenied] = useState(false);

  useEffect(() => {
    if (!browserOwned) {
      return;
    }

    setBrowser(getBrowserAppServices());
  }, [browserOwned]);

  // Ask once per mount. The helper never throws; only a denial changes state.
  useEffect(() => {
    let active = true;

    void requestPersistentStorage().then((result) => {
      if (active && result === 'denied') {
        setPersistenceDenied(true);
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const resolved = provided ?? browser;

  return (
    <section className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold text-[var(--foreground)]">
        {UI_TRANSLATION_EN.nav.settings}
      </h1>
      <p className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
        {UI_TRANSLATION_EN.settings.intro}
      </p>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">{UI_TRANSLATION_EN.settings.appearanceHeading}</h2>
        <p className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
          {UI_TRANSLATION_EN.settings.themeHint}
        </p>
        <ThemeSelector />
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">{UI_TRANSLATION_EN.settings.storageHeading}</h2>
        <p className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
          {UI_TRANSLATION_EN.settings.whereDataLives}
        </p>
        {persistenceDenied ? (
          <p role="status" className="text-base text-[var(--warning)] text-[var(--warning)]">
            {UI_TRANSLATION_EN.settings.storageDenied}
          </p>
        ) : null}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">{UI_TRANSLATION_EN.settings.connectionHeading}</h2>
        <p className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
          {UI_TRANSLATION_EN.settings.connectionHint}
        </p>
        <HealthProbe />
      </section>

      {resolved === null ? (
        <LoadingLine />
      ) : (
        <AppServicesProvider services={resolved}>
          <SettingsContent services={resolved} browserOwned={browserOwned} />
        </AppServicesProvider>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">{UI_TRANSLATION_EN.settings.aiHeading}</h2>
        <p className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
          {UI_TRANSLATION_EN.settings.aiNotInBuild}
        </p>
      </section>

      <LoadDemoDataButton services={resolved} />

      {import.meta.env.DEV ? <LoadDemoProfileStub /> : null}
    </section>
  );
}

function SettingsContent({
  services,
  browserOwned,
}: {
  readonly services: AppServices;
  readonly browserOwned: boolean;
}): ReactElement {
  const text = UI_TRANSLATION_EN.settings;
  const resource = useResource(loadSettings, []);
  const aliveRef = useRef(true);
  const [current, setCurrent] = useState<UserSettings | null>(null);
  const [units, setUnits] = useState<Units>(DEFAULT_UNITS);
  const [timezone, setTimezone] = useState(services.timeZone);
  const [unitsStatus, setUnitsStatus] = useState<SaveStatus>('idle');
  const [timezoneStatus, setTimezoneStatus] = useState<SaveStatus>('idle');
  const [timezoneError, setTimezoneError] = useState<string | null>(null);
  const [exportStatus, setExportStatus] = useState<ExportStatus>(EXPORT_IDLE);
  const [importStatus, setImportStatus] = useState<ImportStatus>(IMPORT_IDLE);
  const [deleteStatus, setDeleteStatus] = useState<DeleteStatus>(DELETE_IDLE);

  useEffect(() => {
    aliveRef.current = true;

    return () => {
      aliveRef.current = false;
    };
  }, []);

  useEffect(() => {
    if (resource.status === 'ready') {
      const newest = pickNewestSettings(resource.data);

      if (newest !== null) {
        setCurrent(newest);
        setUnits(newest.units);
        setTimezone(newest.timezone);
        if (browserOwned) {
          setBrowserAppServicesTimeZone(newest.timezone);
          setBrowserAppServicesUnits(newest.units);
        }
      }
      return;
    }

    if (resource.status === 'empty') {
      setCurrent(null);
      setUnits(DEFAULT_UNITS);
      setTimezone(services.timeZone);
    }
  }, [resource.status, resource.data, services.timeZone, browserOwned]);

  async function saveSettings(field: 'units' | 'timezone'): Promise<void> {
    const setStatus = field === 'units' ? setUnitsStatus : setTimezoneStatus;
    setStatus('loading');
    if (field === 'timezone') {
      setTimezoneError(null);
    }

    try {
      const nowIso = services.now();
      const base = current ?? createDefaultSettings(services, nowIso);
      const candidate: UserSettings = {
        ...base,
        units,
        timezone: timezone.trim(),
        updatedAt: nowIso,
      };
      const parsed = userSettingsSchema.safeParse(candidate);

      if (!parsed.success) {
        if (!aliveRef.current) {
          return;
        }
        setStatus('error');
        if (field === 'timezone') {
          setTimezoneError(text.invalidTimezone);
        }
        return;
      }

      if (!isValidTimeZone(parsed.data.timezone)) {
        if (!aliveRef.current) {
          return;
        }
        setStatus('error');
        if (field === 'timezone') {
          setTimezoneError(text.invalidTimezone);
        }
        return;
      }

      await services.adapter.write('settings', parsed.data);

      if (!aliveRef.current) {
        return;
      }

      setCurrent(parsed.data);
      setStatus('success');
      if (browserOwned) {
        setBrowserAppServicesTimeZone(parsed.data.timezone);
        setBrowserAppServicesUnits(parsed.data.units);
      }
    } catch {
      if (!aliveRef.current) {
        return;
      }
      setStatus('error');
    }
  }

  async function handleExport(): Promise<void> {
    setExportStatus({ status: 'loading' });

    try {
      const blob = await services.adapter.export();

      if (!aliveRef.current) {
        return;
      }

      if (countBlobRecords(blob) === 0) {
        setExportStatus({ status: 'empty' });
        return;
      }

      downloadExportBlob(blob, text.exportFileName);
      setExportStatus({ status: 'success', filename: text.exportFileName });
    } catch {
      if (!aliveRef.current) {
        return;
      }
      setExportStatus({ status: 'error' });
    }
  }

  async function handleImportFile(event: ChangeEvent<HTMLInputElement>): Promise<void> {
    const file = event.target.files?.[0];

    if (file === undefined) {
      setImportStatus(IMPORT_IDLE);
      return;
    }

    setImportStatus({ status: 'loading' });

    try {
      let parsed: unknown;

      try {
        parsed = JSON.parse(await file.text()) as unknown;
      } catch {
        if (aliveRef.current) {
          setImportStatus({ status: 'invalid' });
        }
        return;
      }

      if (!isExportBlobShape(parsed)) {
        if (aliveRef.current) {
          setImportStatus({ status: 'invalid' });
        }
        return;
      }

      const result = await services.adapter.import(parsed);

      if (!aliveRef.current) {
        return;
      }

      setImportStatus({ status: 'success', result });
      resource.reload();
    } catch (caught) {
      if (!aliveRef.current) {
        return;
      }
      setImportStatus({
        status: caught instanceof ImportValidationError ? 'invalid' : 'error',
      });
    }
  }

  async function handleDeleteAll(): Promise<void> {
    setDeleteStatus({ status: 'loading' });

    try {
      let count = 0;

      for (const collection of COLLECTION_NAMES) {
        const records = await services.adapter.list(collection, { includeDeleted: true });

        for (const record of records) {
          if (record.deletedAt !== null) {
            continue;
          }
          await services.adapter.delete(collection, record.id);
          count += 1;
        }
      }

      if (!aliveRef.current) {
        return;
      }

      if (count === 0) {
        setDeleteStatus({ status: 'empty' });
        return;
      }

      setCurrent(null);
      setUnits(DEFAULT_UNITS);
      setTimezone(services.timeZone);
      if (browserOwned) {
        setBrowserAppServicesUnits(DEFAULT_UNITS);
      }
      setDeleteStatus({ status: 'success', count });
      resource.reload();
    } catch {
      if (!aliveRef.current) {
        return;
      }
      setDeleteStatus({ status: 'error' });
    }
  }

  if (resource.status === 'loading') {
    return <LoadingLine />;
  }

  if (resource.status === 'error') {
    return <ErrorLine onRetry={resource.reload} />;
  }

  return (
    <div className="flex flex-col gap-4">
      {resource.status === 'empty' ? <EmptyLine text={text.settingsEmpty} /> : null}

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">{text.exportHeading}</h2>
        <p className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
          {text.exportDescription}
        </p>
        <div>
          <button
            type="button"
            onClick={() => void handleExport()}
            disabled={exportStatus.status === 'loading'}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] min-h-11 px-3 text-sm font-medium disabled:opacity-60 dark:bg-[var(--card)]"
          >
            {text.exportAction}
          </button>
        </div>
        {exportStatus.status === 'loading' ? <LoadingLine text={text.exportLoading} /> : null}
        {exportStatus.status === 'success' ? (
          <p
            role="status"
            className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]"
          >
            {formatUiText(text.exportSuccess, { filename: exportStatus.filename })}
          </p>
        ) : null}
        {exportStatus.status === 'empty' ? <EmptyLine text={text.exportEmpty} /> : null}
        {exportStatus.status === 'error' ? (
          <p role="alert" className="text-base text-[var(--warning)] text-[var(--warning)]">
            {text.exportFailed}
          </p>
        ) : null}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">{UI_TRANSLATION_EN.calendar.heading}</h2>
        <IcsDownloadButton services={services} />
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">{text.importHeading}</h2>
        <p className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
          {text.importDescription}
        </p>
        <label
          htmlFor="settings-import-file"
          className="text-base font-medium text-[var(--foreground)] dark:text-[var(--foreground)]"
        >
          {text.importLabel}
        </label>
        <input
          id="settings-import-file"
          type="file"
          accept="application/json,.json"
          onChange={(event) => void handleImportFile(event)}
          className="min-h-11 w-full rounded-md border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-base text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] aria-invalid:border-[var(--destructive)] min-h-11 w-full text-base"
        />
        {importStatus.status === 'loading' ? <LoadingLine text={text.importLoading} /> : null}
        {importStatus.status === 'idle' ? <EmptyLine text={text.importEmpty} /> : null}
        {importStatus.status === 'success' ? (
          <p
            role="status"
            className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]"
          >
            {formatUiText(text.importSuccess, {
              added: String(importStatus.result.added),
              updated: String(importStatus.result.updated),
              deleted: String(importStatus.result.deleted),
              skipped: String(importStatus.result.skipped),
            })}
          </p>
        ) : null}
        {importStatus.status === 'invalid' ? (
          <p role="alert" className="text-base text-[var(--warning)] text-[var(--warning)]">
            {text.importInvalid}
          </p>
        ) : null}
        {importStatus.status === 'error' ? (
          <p role="alert" className="text-base text-[var(--warning)] text-[var(--warning)]">
            {text.importFailed}
          </p>
        ) : null}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">{text.deleteHeading}</h2>
        <p className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
          {text.deleteDescription}
        </p>
        {deleteStatus.status === 'confirm' ? (
          <div className="flex flex-col gap-2">
            <p role="alert" className="text-base text-[var(--warning)] text-[var(--warning)]">
              {text.deleteConfirmQuestion}
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => void handleDeleteAll()}
                className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] min-h-11 border border-[var(--warning-border)] px-3 text-sm font-medium text-[var(--warning)] hover:bg-[var(--warning-surface)] dark:border-[var(--warning-border)] dark:bg-[var(--card)] text-[var(--warning)]"
              >
                {text.deleteConfirmAction}
              </button>
              <button
                type="button"
                onClick={() => setDeleteStatus(DELETE_IDLE)}
                className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] min-h-11 px-3 text-sm font-medium dark:border-[var(--border)] dark:bg-[var(--card)] dark:text-[var(--foreground)] dark:hover:bg-[var(--card)]"
              >
                {text.deleteCancelAction}
              </button>
            </div>
          </div>
        ) : (
          <div>
            <button
              type="button"
              onClick={() => setDeleteStatus({ status: 'confirm' })}
              disabled={deleteStatus.status === 'loading'}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] min-h-11 px-3 text-sm font-medium disabled:opacity-60 dark:bg-[var(--card)]"
            >
              {text.deleteAction}
            </button>
          </div>
        )}
        {deleteStatus.status === 'loading' ? <LoadingLine text={text.deleteLoading} /> : null}
        {deleteStatus.status === 'success' ? (
          <p
            role="status"
            className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]"
          >
            {formatUiText(text.deleteSuccess, { count: String(deleteStatus.count) })}
          </p>
        ) : null}
        {deleteStatus.status === 'empty' ? <EmptyLine text={text.deleteEmpty} /> : null}
        {deleteStatus.status === 'error' ? (
          <p role="alert" className="text-base text-[var(--warning)] text-[var(--warning)]">
            {text.deleteFailed}
          </p>
        ) : null}
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">{text.unitsHeading}</h2>
        <fieldset className="flex flex-col gap-2">
          <legend className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]">
            {text.unitsLegend}
          </legend>
          <label className="flex min-h-11 items-center gap-2 text-base text-[var(--foreground)] dark:text-[var(--foreground)]">
            <input
              type="radio"
              name="settings-units"
              value="metric"
              checked={units === 'metric'}
              onChange={() => setUnits('metric')}
              className="min-h-11 min-w-11"
            />
            <span>{text.unitsMetric}</span>
          </label>
          <label className="flex min-h-11 items-center gap-2 text-base text-[var(--foreground)] dark:text-[var(--foreground)]">
            <input
              type="radio"
              name="settings-units"
              value="imperial"
              checked={units === 'imperial'}
              onChange={() => setUnits('imperial')}
              className="min-h-11 min-w-11"
            />
            <span>{text.unitsImperial}</span>
          </label>
          <div>
            <button
              type="button"
              onClick={() => void saveSettings('units')}
              disabled={unitsStatus === 'loading'}
              className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] min-h-11 px-3 text-sm font-medium disabled:opacity-60 dark:bg-[var(--card)]"
            >
              {text.saveUnits}
            </button>
          </div>
          {unitsStatus === 'loading' ? <LoadingLine text={text.saveLoading} /> : null}
          {unitsStatus === 'success' ? (
            <p
              role="status"
              className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]"
            >
              {text.saveSuccess}
            </p>
          ) : null}
          {unitsStatus === 'error' ? (
            <p role="alert" className="text-base text-[var(--warning)] text-[var(--warning)]">
              {text.saveFailed}
            </p>
          ) : null}
        </fieldset>
      </section>

      <section className="flex flex-col gap-2">
        <h2 className="text-lg font-semibold">{text.timezoneHeading}</h2>
        <label
          htmlFor="settings-timezone"
          className="text-base font-medium text-[var(--foreground)] dark:text-[var(--foreground)]"
        >
          {text.timezoneLabel}
        </label>
        <input
          id="settings-timezone"
          type="text"
          value={timezone}
          aria-describedby="settings-timezone-hint"
          onChange={(event) => setTimezone(event.target.value)}
          className="min-h-11 w-full rounded-md border border-[var(--input)] bg-[var(--card)] px-3 py-2 text-base text-[var(--foreground)] placeholder:text-[var(--muted-foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] aria-invalid:border-[var(--destructive)] min-h-11 w-full px-3 text-base"
        />
        <p
          id="settings-timezone-hint"
          className="text-sm text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]"
        >
          {text.timezoneHint}
        </p>
        <div>
          <button
            type="button"
            onClick={() => void saveSettings('timezone')}
            disabled={timezoneStatus === 'loading'}
            className="inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md px-3 text-sm font-medium transition-colors active:opacity-90 disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--muted)] min-h-11 px-3 text-sm font-medium disabled:opacity-60 dark:bg-[var(--card)]"
          >
            {text.saveTimezone}
          </button>
        </div>
        {timezoneStatus === 'loading' ? <LoadingLine text={text.saveLoading} /> : null}
        {timezoneStatus === 'success' ? (
          <p
            role="status"
            className="text-base text-[var(--muted-foreground)] dark:text-[var(--muted-foreground)]"
          >
            {text.saveSuccess}
          </p>
        ) : null}
        {timezoneStatus === 'error' && timezoneError === null ? (
          <p role="alert" className="text-base text-[var(--warning)] text-[var(--warning)]">
            {text.saveFailed}
          </p>
        ) : null}
        {timezoneError === null ? null : (
          <p role="alert" className="text-base text-[var(--warning)] text-[var(--warning)]">
            {timezoneError}
          </p>
        )}
      </section>
    </div>
  );
}

/** Read and validate every stored settings record; invalid rows are ignored, newest wins. */
async function loadSettings(services: AppServices): Promise<readonly UserSettings[]> {
  const records = await services.adapter.list('settings');
  const parsed: UserSettings[] = [];

  for (const record of records) {
    const result = userSettingsSchema.safeParse(record);

    if (result.success) {
      parsed.push(result.data);
    }
  }

  return parsed;
}

function pickNewestSettings(settings: readonly UserSettings[] | null): UserSettings | null {
  if (settings === null || settings.length === 0) {
    return null;
  }

  let newest = settings[0] ?? null;

  for (const candidate of settings) {
    if (newest === null || isNewer(candidate, newest)) {
      newest = candidate;
    }
  }

  return newest;
}

function isNewer(candidate: UserSettings, current: UserSettings): boolean {
  const candidateMs = Date.parse(candidate.updatedAt);
  const currentMs = Date.parse(current.updatedAt);

  if (candidateMs !== currentMs) {
    return candidateMs > currentMs;
  }

  return candidate.id.localeCompare(current.id) < 0;
}

function createDefaultSettings(services: AppServices, nowIso: string): UserSettings {
  const id = createUlid(Date.parse(nowIso), (count) =>
    globalThis.crypto.getRandomValues(new Uint8Array(count)),
  );

  return {
    id,
    schemaVersion: 1,
    createdAt: nowIso,
    updatedAt: nowIso,
    deletedAt: null,
    timezone: services.timeZone,
    units: DEFAULT_UNITS,
    defaultSessionTimes: { ...DEFAULT_SESSION_TIMES },
    ai: { enabled: false, monthlyCallBudget: DEFAULT_AI_MONTHLY_CALL_BUDGET },
  };
}

function isValidTimeZone(timeZone: string): boolean {
  try {
    toLocalDate(TIMEZONE_PROBE_INSTANT, timeZone);
    return true;
  } catch {
    return false;
  }
}

function countBlobRecords(blob: ExportBlob): number {
  let total = 0;

  for (const name of COLLECTION_NAMES) {
    const rows = blob.collections?.[name];

    if (Array.isArray(rows)) {
      total += rows.length;
    }
  }

  return total;
}

function isExportBlobShape(value: unknown): value is ExportBlob {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const candidate = value as Record<string, unknown>;

  return (
    typeof candidate.schemaVersion === 'number' &&
    typeof candidate.exportedAt === 'string' &&
    typeof candidate.checksum === 'string' &&
    typeof candidate.collections === 'object' &&
    candidate.collections !== null &&
    !Array.isArray(candidate.collections)
  );
}

/**
 * Hand the export JSON to the browser as a download. When the environment has no object-URL API
 * (jsdom), the export is still reported as ready — nothing leaves the device either way.
 */
function downloadExportBlob(blob: ExportBlob, filename: string): void {
  if (typeof document === 'undefined' || typeof URL === 'undefined') {
    return;
  }

  if (typeof URL.createObjectURL !== 'function') {
    return;
  }

  const url = URL.createObjectURL(new Blob([JSON.stringify(blob)], { type: 'application/json' }));

  try {
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.rel = 'noopener';
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    URL.revokeObjectURL(url);
  }
}
