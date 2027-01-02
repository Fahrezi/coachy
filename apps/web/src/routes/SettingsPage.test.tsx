import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type UserSettings } from '@coach/shared';
import {
  COLLECTION_NAMES,
  ImportValidationError,
  type CollectionName,
  type ExportBlob,
  type ImportResult,
  type StorageAdapter,
  type SyncableRecord,
} from '@coach/storage';

import type { AppServices } from '../app/services';
import type { PersistResult } from '../storage/persist';
import { UI_TRANSLATION_EN, formatUiText } from '../ui/translation';
import SettingsPage from './SettingsPage';

const { persistMock } = vi.hoisted(() => ({
  persistMock: vi.fn<() => Promise<PersistResult>>(),
}));

vi.mock('../storage/persist', () => ({ requestPersistentStorage: persistMock }));

const TEXT = UI_TRANSLATION_EN.settings;
const NOW = '2026-12-06T05:00:00.000Z';

const SETTINGS_RECORD: UserSettings = {
  id: '01J000000000000000000000S1',
  schemaVersion: 1,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  timezone: 'Asia/Jakarta',
  units: 'metric',
  defaultSessionTimes: { quality: '05:30', long: '05:00', strength: '18:00' },
  ai: { enabled: false, monthlyCallBudget: 20 },
};

function emptyCollections(): Record<CollectionName, SyncableRecord[]> {
  const collections = {} as Record<CollectionName, SyncableRecord[]>;
  for (const name of COLLECTION_NAMES) {
    collections[name] = [];
  }
  return collections;
}

function exportBlob(records: SyncableRecord[] = []): ExportBlob {
  const collections = emptyCollections();
  collections.settings = [...records];
  return {
    schemaVersion: 2,
    exportedAt: NOW,
    checksum: `sha256:${'0'.repeat(64)}`,
    collections,
  };
}

interface FakeAdapterOptions {
  readonly list?: StorageAdapter['list'];
  readonly write?: StorageAdapter['write'];
  readonly delete?: StorageAdapter['delete'];
  readonly export?: StorageAdapter['export'];
  readonly import?: StorageAdapter['import'];
  readonly read?: StorageAdapter['read'];
}

function fakeAdapter(options: FakeAdapterOptions = {}) {
  const writes: { collection: CollectionName; record: SyncableRecord }[] = [];
  const deletes: { collection: CollectionName; id: string }[] = [];
  const listed: CollectionName[] = [];
  const defaultRead = (async () => null) as unknown as StorageAdapter['read'];
  const adapter: StorageAdapter = {
    read: options.read ?? defaultRead,
    write:
      options.write ??
      (async (collection, record) => {
        writes.push({ collection, record });
      }),
    list:
      options.list ??
      (async (collection) => {
        listed.push(collection);
        return [];
      }),
    delete:
      options.delete ??
      (async (collection, id) => {
        deletes.push({ collection, id });
      }),
    export: options.export ?? (async () => exportBlob()),
    import: options.import ?? (async () => ({ added: 1, updated: 2, deleted: 3, skipped: 4 })),
    onChange: () => () => undefined,
  };

  return { adapter, writes, deletes, listed };
}

function servicesFor(adapter: StorageAdapter): AppServices {
  return { adapter, now: () => NOW, timeZone: 'Asia/Jakarta' };
}

function renderSettings(adapter: StorageAdapter) {
  return render(
    <MemoryRouter initialEntries={['/settings']}>
      <SettingsPage services={servicesFor(adapter)} />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  localStorage.clear();
  persistMock.mockReset();
  persistMock.mockResolvedValue('unavailable');

  if (typeof URL.createObjectURL !== 'function') {
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn(() => 'blob:settings-test'),
    });
  }
  if (typeof URL.revokeObjectURL !== 'function') {
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: vi.fn(),
    });
  }
  // jsdom does not implement anchor navigation; the export test would otherwise emit an async
  // "Not implemented: navigation to another Document" warning that can race under parallel load.
  vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('SettingsPage — content, storage status and AI line (AC-F01-7)', () => {
  it('renders one h1, the honest data line and the static AI line', async () => {
    const { adapter } = fakeAdapter();
    renderSettings(adapter);

    expect(await screen.findByRole('button', { name: TEXT.exportAction })).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toStrictEqual([
      'Settings',
    ]);
    expect(screen.getByText(TEXT.whereDataLives)).toBeTruthy();
    expect(screen.getByText(TEXT.aiNotInBuild)).toBeTruthy();
    expect(document.body.textContent).not.toMatch(/gateway|OpenAI|provider key/i);
  });

  it('shows the persistence denial banner when the browser denies persistence', async () => {
    persistMock.mockResolvedValue('denied');
    const { adapter } = fakeAdapter();
    renderSettings(adapter);

    expect(await screen.findByText(TEXT.storageDenied)).toBeTruthy();
    expect(screen.getByText(TEXT.storageDenied).getAttribute('role')).toBe('status');
  });

  it('requests persistence once per mount and shows no banner for granted/unavailable', async () => {
    persistMock.mockResolvedValue('granted');
    const { adapter } = fakeAdapter();
    const { rerender } = renderSettings(adapter);

    await screen.findByRole('button', { name: TEXT.exportAction });
    rerender(
      <MemoryRouter initialEntries={['/settings']}>
        <SettingsPage services={servicesFor(adapter)} />
      </MemoryRouter>,
    );

    expect(persistMock).toHaveBeenCalledTimes(1);
    expect(screen.queryByText(TEXT.storageDenied)).toBeNull();
  });

  it('renders the loading line while settings are read, then the empty line for zero records', async () => {
    let resolveList: (rows: SyncableRecord[]) => void = () => {};
    const pending = new Promise<SyncableRecord[]>((resolve) => {
      resolveList = resolve;
    });
    const { adapter } = fakeAdapter({ list: async () => pending });

    renderSettings(adapter);
    expect(screen.getByText(UI_TRANSLATION_EN.states.loading)).toBeTruthy();

    resolveList([]);

    expect(await screen.findByText(TEXT.settingsEmpty)).toBeTruthy();
    expect(screen.getByRole('button', { name: TEXT.exportAction })).toBeTruthy();
  });

  it('renders the error line and recovers on Retry when the adapter rejects', async () => {
    let fail = true;
    const { adapter } = fakeAdapter({
      list: async () => {
        if (fail) {
          throw new Error('storage offline');
        }
        return [];
      },
    });

    renderSettings(adapter);

    expect(await screen.findByText(UI_TRANSLATION_EN.states.error)).toBeTruthy();
    expect(document.body.textContent).not.toContain('storage offline');

    fail = false;
    fireEvent.click(screen.getByRole('button', { name: UI_TRANSLATION_EN.states.retry }));

    expect(await screen.findByText(TEXT.settingsEmpty)).toBeTruthy();
  });

  it('never logs to the console and only calls the same-origin health probe', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      expect(input).toBe('/api/health');
      expect(init?.method).toBe('GET');
      return new Response(JSON.stringify({ status: 'ok', service: 'coach-api' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });
    vi.stubGlobal('fetch', fetchMock);
    const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );
    const { adapter } = fakeAdapter({ list: async () => [SETTINGS_RECORD] });

    renderSettings(adapter);
    await screen.findByRole('button', { name: TEXT.exportAction });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toBe('/api/health');
    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });
});

describe('SettingsPage — export, import and delete all (AC-F01-7)', () => {
  it('exports the ExportBlob JSON and shows success', async () => {
    const exportMock = vi.fn(async () => exportBlob([SETTINGS_RECORD]));
    const { adapter } = fakeAdapter({ export: exportMock });
    renderSettings(adapter);

    fireEvent.click(await screen.findByRole('button', { name: TEXT.exportAction }));

    expect(
      await screen.findByText(formatUiText(TEXT.exportSuccess, { filename: TEXT.exportFileName })),
    ).toBeTruthy();
    expect(exportMock).toHaveBeenCalledTimes(1);
  });

  it('shows the empty state when there is nothing to export', async () => {
    const { adapter } = fakeAdapter({ export: async () => exportBlob() });
    renderSettings(adapter);

    fireEvent.click(await screen.findByRole('button', { name: TEXT.exportAction }));

    expect(await screen.findByText(TEXT.exportEmpty)).toBeTruthy();
  });

  it('shows the error line when export rejects', async () => {
    const { adapter } = fakeAdapter({
      export: async () => {
        throw new Error('export failed');
      },
    });
    renderSettings(adapter);

    fireEvent.click(await screen.findByRole('button', { name: TEXT.exportAction }));

    expect(await screen.findByText(TEXT.exportFailed)).toBeTruthy();
    expect(document.body.textContent).not.toContain('export failed');
  });

  it('imports a chosen file and shows the counts returned by the adapter', async () => {
    const importMock = vi.fn(async (): Promise<ImportResult> => ({
      added: 4,
      updated: 3,
      deleted: 2,
      skipped: 1,
    }));
    const { adapter } = fakeAdapter({ import: importMock });
    renderSettings(adapter);

    const input = await screen.findByLabelText(TEXT.importLabel);
    const file = new File([JSON.stringify(exportBlob([SETTINGS_RECORD]))], 'export.json', {
      type: 'application/json',
    });
    fireEvent.change(input, { target: { files: [file] } });

    expect(
      await screen.findByText(
        formatUiText(TEXT.importSuccess, { added: '4', updated: '3', deleted: '2', skipped: '1' }),
      ),
    ).toBeTruthy();
    expect(importMock).toHaveBeenCalledTimes(1);
  });

  it('rejects a malformed file with a clear error and writes nothing', async () => {
    const importMock = vi.fn();
    const { adapter } = fakeAdapter({ import: importMock });
    renderSettings(adapter);

    const input = await screen.findByLabelText(TEXT.importLabel);
    const file = new File(['{not json'], 'broken.json', { type: 'application/json' });
    fireEvent.change(input, { target: { files: [file] } });

    expect(await screen.findByText(TEXT.importInvalid)).toBeTruthy();
    expect(importMock).not.toHaveBeenCalled();
  });

  it('rejects a JSON file that is not an export shape without calling the adapter', async () => {
    const importMock = vi.fn();
    const { adapter } = fakeAdapter({ import: importMock });
    renderSettings(adapter);

    const input = await screen.findByLabelText(TEXT.importLabel);
    const file = new File([JSON.stringify({ hello: 'world' })], 'other.json', {
      type: 'application/json',
    });
    fireEvent.change(input, { target: { files: [file] } });

    expect(await screen.findByText(TEXT.importInvalid)).toBeTruthy();
    expect(importMock).not.toHaveBeenCalled();
  });

  it('treats an adapter ImportValidationError as a clear invalid-file error', async () => {
    const { adapter } = fakeAdapter({
      import: async () => {
        throw new ImportValidationError(['checksum']);
      },
    });
    renderSettings(adapter);

    const input = await screen.findByLabelText(TEXT.importLabel);
    const file = new File([JSON.stringify(exportBlob())], 'tampered.json', {
      type: 'application/json',
    });
    fireEvent.change(input, { target: { files: [file] } });

    expect(await screen.findByText(TEXT.importInvalid)).toBeTruthy();
    expect(document.body.textContent).not.toContain('checksum');
  });

  it('treats an adapter rejection as an import failure', async () => {
    const { adapter } = fakeAdapter({
      import: async () => {
        throw new Error('disk full');
      },
    });
    renderSettings(adapter);

    const input = await screen.findByLabelText(TEXT.importLabel);
    const file = new File([JSON.stringify(exportBlob())], 'export.json', {
      type: 'application/json',
    });
    fireEvent.change(input, { target: { files: [file] } });

    expect(await screen.findByText(TEXT.importFailed)).toBeTruthy();
    expect(document.body.textContent).not.toContain('disk full');
  });

  it('delete-all needs a two-step confirm, then deletes every collection record', async () => {
    const { adapter, deletes, listed } = fakeAdapter({
      list: async (collection) => {
        listed.push(collection);
        return collection === 'settings'
          ? [SETTINGS_RECORD]
          : [
              {
                id: '01J000000000000000000000B1',
                schemaVersion: 1,
                createdAt: NOW,
                updatedAt: NOW,
                deletedAt: null,
              },
            ];
      },
    });
    renderSettings(adapter);

    fireEvent.click(await screen.findByRole('button', { name: TEXT.deleteAction }));

    expect(screen.getByText(TEXT.deleteConfirmQuestion)).toBeTruthy();
    expect(deletes).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: TEXT.deleteConfirmAction }));

    expect(
      await screen.findByText(
        formatUiText(TEXT.deleteSuccess, { count: String(COLLECTION_NAMES.length * 1) }),
      ),
    ).toBeTruthy();
    expect([...new Set(listed)].sort()).toStrictEqual([...COLLECTION_NAMES].sort());
    expect(listed.length).toBeGreaterThanOrEqual(COLLECTION_NAMES.length);
    expect(deletes).toHaveLength(COLLECTION_NAMES.length);
  });

  it('delete-all can be cancelled without deleting anything', async () => {
    const { adapter, deletes } = fakeAdapter({ list: async () => [SETTINGS_RECORD] });
    renderSettings(adapter);

    fireEvent.click(await screen.findByRole('button', { name: TEXT.deleteAction }));
    fireEvent.click(screen.getByRole('button', { name: TEXT.deleteCancelAction }));

    expect(screen.queryByText(TEXT.deleteConfirmQuestion)).toBeNull();
    expect(deletes).toHaveLength(0);
  });

  it('delete-all on an empty adapter renders the empty state', async () => {
    const { adapter } = fakeAdapter({ list: async () => [] });
    renderSettings(adapter);

    fireEvent.click(await screen.findByRole('button', { name: TEXT.deleteAction }));
    fireEvent.click(screen.getByRole('button', { name: TEXT.deleteConfirmAction }));

    expect(await screen.findByText(TEXT.deleteEmpty)).toBeTruthy();
  });

  it('delete-all rejects with an error line and no raw error text', async () => {
    const { adapter } = fakeAdapter({
      list: async () => [SETTINGS_RECORD],
      delete: async () => {
        throw new Error('cannot delete');
      },
    });
    renderSettings(adapter);

    fireEvent.click(await screen.findByRole('button', { name: TEXT.deleteAction }));
    fireEvent.click(screen.getByRole('button', { name: TEXT.deleteConfirmAction }));

    expect(await screen.findByText(TEXT.deleteFailed)).toBeTruthy();
    expect(document.body.textContent).not.toContain('cannot delete');
  });
});

describe('SettingsPage — units and timezone persisted to UserSettings (AC-F01-7)', () => {
  it('prefills the stored units and timezone', async () => {
    const { adapter } = fakeAdapter({ list: async () => [SETTINGS_RECORD] });
    renderSettings(adapter);

    const metric = (await screen.findByRole('radio', {
      name: TEXT.unitsMetric,
    })) as HTMLInputElement;
    const timezone = screen.getByLabelText(TEXT.timezoneLabel) as HTMLInputElement;

    expect(metric.checked).toBe(true);
    expect(timezone.value).toBe('Asia/Jakarta');
  });

  it('persists imperial units to the settings record', async () => {
    const { adapter, writes } = fakeAdapter({ list: async () => [SETTINGS_RECORD] });
    renderSettings(adapter);

    fireEvent.click(await screen.findByRole('radio', { name: TEXT.unitsImperial }));
    fireEvent.click(screen.getByRole('button', { name: TEXT.saveUnits }));

    await waitFor(() => {
      expect(writes).toHaveLength(1);
    });
    expect(writes[0]?.collection).toBe('settings');
    expect((writes[0]?.record as UserSettings).units).toBe('imperial');
    expect(screen.getByText(TEXT.saveSuccess)).toBeTruthy();
  });

  it('creates a settings record when none exists, with the schema AI default (disabled)', async () => {
    const { adapter, writes } = fakeAdapter({ list: async () => [] });
    renderSettings(adapter);

    fireEvent.click(await screen.findByRole('radio', { name: TEXT.unitsImperial }));
    fireEvent.click(screen.getByRole('button', { name: TEXT.saveUnits }));

    await waitFor(() => {
      expect(writes).toHaveLength(1);
    });
    const record = writes[0]?.record as UserSettings;
    expect(record.units).toBe('imperial');
    expect(record.timezone).toBe('Asia/Jakarta');
    expect(record.ai.enabled).toBe(false);
    expect(record.ai.monthlyCallBudget).toBe(20);
  });

  it('persists a valid timezone to the settings record', async () => {
    const { adapter, writes } = fakeAdapter({ list: async () => [SETTINGS_RECORD] });
    renderSettings(adapter);

    const timezone = (await screen.findByLabelText(TEXT.timezoneLabel)) as HTMLInputElement;
    fireEvent.change(timezone, { target: { value: 'Europe/Berlin' } });
    fireEvent.click(screen.getByRole('button', { name: TEXT.saveTimezone }));

    await waitFor(() => {
      expect(writes).toHaveLength(1);
    });
    expect((writes[0]?.record as UserSettings).timezone).toBe('Europe/Berlin');
  });

  it('rejects an invalid timezone with a clear message and writes nothing', async () => {
    const { adapter, writes } = fakeAdapter({ list: async () => [SETTINGS_RECORD] });
    renderSettings(adapter);

    const timezone = (await screen.findByLabelText(TEXT.timezoneLabel)) as HTMLInputElement;
    fireEvent.change(timezone, { target: { value: 'Mars/Olympus' } });
    fireEvent.click(screen.getByRole('button', { name: TEXT.saveTimezone }));

    expect(await screen.findByText(TEXT.invalidTimezone)).toBeTruthy();
    expect(writes).toHaveLength(0);
  });

  it('rejects an empty timezone through userSettingsSchema and writes nothing', async () => {
    const { adapter, writes } = fakeAdapter({ list: async () => [SETTINGS_RECORD] });
    renderSettings(adapter);

    const timezone = (await screen.findByLabelText(TEXT.timezoneLabel)) as HTMLInputElement;
    fireEvent.change(timezone, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: TEXT.saveTimezone }));

    expect(await screen.findByText(TEXT.invalidTimezone)).toBeTruthy();
    expect(writes).toHaveLength(0);
  });

  it('shows a save error when the adapter rejects the write', async () => {
    const { adapter } = fakeAdapter({
      list: async () => [SETTINGS_RECORD],
      write: async () => {
        throw new Error('write failed');
      },
    });
    renderSettings(adapter);

    fireEvent.click(await screen.findByRole('radio', { name: TEXT.unitsImperial }));
    fireEvent.click(screen.getByRole('button', { name: TEXT.saveUnits }));

    expect(await screen.findByText(TEXT.saveFailed)).toBeTruthy();
    expect(document.body.textContent).not.toContain('write failed');
  });

  it('renders no raw script tag from a stored timezone value', async () => {
    const { adapter } = fakeAdapter({
      list: async () => [
        {
          ...SETTINGS_RECORD,
          timezone: '<script>alert(1)</script>',
        },
      ],
    });
    const { container } = renderSettings(adapter);

    const timezone = (await screen.findByLabelText(TEXT.timezoneLabel)) as HTMLInputElement;
    await waitFor(() => {
      expect(timezone.value).toBe('<script>alert(1)</script>');
    });
    expect(container.querySelector('script')).toBeNull();
  });
});

describe('SettingsPage — Demo data section (F02, AC-F02-1, AC-F02-5)', () => {
  const DEMO_STATUS = formatUiText(TEXT.demoDataStatus, {
    weeks: '12',
    activities: '20',
    runReviews: '22',
    strengthSessions: '36',
  });

  it('renders the Demo data heading, the honest intro and the Load demo data button', async () => {
    const { adapter, listed } = fakeAdapter();
    renderSettings(adapter);

    const heading = await screen.findByRole('heading', { level: 2, name: TEXT.demoDataHeading });
    expect(heading.textContent).toBe('Demo data');
    expect(screen.getByText(TEXT.demoDataIntro)).toBeTruthy();
    const buttons = screen.getAllByRole('button', { name: TEXT.demoDataButton });
    expect(buttons).toHaveLength(1);
    const button = buttons[0] as HTMLButtonElement;
    expect(button.textContent).toBe('Load demo data');
    expect(button.getAttribute('type')).toBe('button');
    expect(button.className).toContain('min-h-11');
    expect(button.className).toContain('border-[var(--input)]');
    // The section starts idle: no demo status line and no demo data read before the first click.
    expect(screen.queryByText(DEMO_STATUS)).toBeNull();
    expect(screen.queryByText(TEXT.demoDataConfirm)).toBeNull();
    expect(listed.filter((name) => name !== 'settings' && name !== 'plans')).toStrictEqual([]);
  });

  it('loads the demo dataset on an empty store and reports the counts', async () => {
    const writes: { collection: CollectionName; record: SyncableRecord }[] = [];
    const { adapter } = fakeAdapter({
      write: async (collection, record) => {
        writes.push({ collection, record });
      },
    });
    renderSettings(adapter);

    fireEvent.click(await screen.findByRole('button', { name: TEXT.demoDataButton }));

    const status = await screen.findByText(DEMO_STATUS);
    expect(status.getAttribute('role')).toBe('status');
    expect(writes.length).toBeGreaterThan(0);
    expect(new Set(writes.map((call) => call.collection)).size).toBe(10);
    expect(writes.some((call) => call.collection === 'advice')).toBe(false);
    expect(writes.some((call) => call.collection === 'adjustments')).toBe(false);
  });

  it('confirms first on a non-empty store and writes only on Load anyway', async () => {
    const writes: { collection: CollectionName; record: SyncableRecord }[] = [];
    const { adapter } = fakeAdapter({
      list: async () => [SETTINGS_RECORD],
      write: async (collection, record) => {
        writes.push({ collection, record });
      },
    });
    renderSettings(adapter);

    fireEvent.click(await screen.findByRole('button', { name: TEXT.demoDataButton }));
    expect(await screen.findByText(TEXT.demoDataConfirm)).toBeTruthy();
    expect(writes).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: TEXT.demoDataConfirmButton }));

    expect(await screen.findByText(DEMO_STATUS)).toBeTruthy();
    expect(writes.length).toBeGreaterThan(0);
    expect(screen.queryByText(TEXT.demoDataConfirm)).toBeNull();
  });

  it('cancelling the confirmation writes nothing', async () => {
    const writes: { collection: CollectionName; record: SyncableRecord }[] = [];
    const { adapter } = fakeAdapter({
      list: async () => [SETTINGS_RECORD],
      write: async (collection, record) => {
        writes.push({ collection, record });
      },
    });
    renderSettings(adapter);

    fireEvent.click(await screen.findByRole('button', { name: TEXT.demoDataButton }));
    expect(await screen.findByText(TEXT.demoDataConfirm)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: TEXT.demoDataCancel }));

    expect(screen.queryByText(TEXT.demoDataConfirm)).toBeNull();
    expect(writes).toHaveLength(0);
    expect(screen.getByRole('button', { name: TEXT.demoDataButton })).toBeTruthy();
  });

  it('shows the fixed error line when the demo write fails, with no raw error text', async () => {
    const { adapter } = fakeAdapter({
      write: async () => {
        throw new Error('write failed');
      },
    });
    renderSettings(adapter);

    fireEvent.click(await screen.findByRole('button', { name: TEXT.demoDataButton }));

    expect(await screen.findByText(TEXT.demoDataError)).toBeTruthy();
    expect(document.body.textContent).not.toContain('write failed');
  });

  it('shows the Reset demo plan control only when the DEV flag is on', async () => {
    vi.stubEnv('DEV', true);
    const development = fakeAdapter();
    renderSettings(development.adapter);

    expect(await screen.findByRole('button', { name: 'Reset demo plan' })).toBeTruthy();

    cleanup();
    vi.stubEnv('DEV', false);
    const production = fakeAdapter();
    renderSettings(production.adapter);

    expect(await screen.findByRole('button', { name: TEXT.demoDataButton })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Reset demo plan' })).toBeNull();
  });
});
