/**
 * F01 — the real Settings screen (AC-F01-7; REQ-F01-7; DR-110 B/E/F).
 *
 * jsdom acceptance over `SettingsPage` with a fake `StorageAdapter`:
 * - storage status + honest data-location line, one-time persistence request
 *   and the denial banner only;
 * - loading / empty / error + Retry;
 * - export produces a valid `ExportBlob` JSON download; empty and error states;
 * - import shows the adapter's counts; malformed/wrong-shape files and adapter
 *   rejections show a clear translated error and write nothing;
 * - delete-all is a two-step confirm that lists every collection and deletes
 *   every live record per collection (no export/import shortcut, soft-deleted
 *   rows skipped);
 * - units and timezone persist to `UserSettings` (schema-valid, AI disabled);
 * - the static AI line, all copy from the translation file, no raw error text,
 *   no network, no console output, XSS rendered as text.
 */
/** @vitest-environment jsdom */
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { userSettingsSchema, type UserSettings } from '@coach/shared';
import {
  COLLECTION_NAMES,
  ImportValidationError,
  type CollectionName,
  type ExportBlob,
  type ImportResult,
  type StorageAdapter,
  type SyncableRecord,
} from '@coach/storage';

import SettingsPage from '../../../apps/web/src/routes/SettingsPage';
import { UI_TRANSLATION_EN, formatUiText } from '../../../apps/web/src/ui/translation';
import {
  clearPersist,
  createFakeAdapter,
  makeExportBlob,
  makeRecord,
  makeServices,
  makeSettingsRecord,
  NOW,
  SETTINGS_ID,
  TIME_ZONE,
  XSS_PAYLOAD,
} from './f01-fixtures';

const TEXT = UI_TRANSLATION_EN.settings;

function renderSettings(adapter: StorageAdapter): ReturnType<typeof render> {
  return render(<SettingsPage services={makeServices(adapter)} />);
}

function readBlob(blob: Blob): Promise<string> {
  if (typeof blob.text === 'function') {
    return blob.text();
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });
}

async function chooseFile(input: HTMLElement, file: File): Promise<void> {
  fireEvent.change(input, { target: { files: [file] } });
}

afterEach(() => {
  cleanup();
  clearPersist();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('AC-F01-7 — Settings content, storage status and the static AI line', () => {
  it('renders one h1, the data-location line and the static AI line with no gateway or AI control', async () => {
    const { adapter } = createFakeAdapter();
    renderSettings(adapter);

    expect(await screen.findByRole('button', { name: TEXT.exportAction })).toBeTruthy();
    expect(screen.getAllByRole('heading', { level: 1 }).map((h) => h.textContent)).toEqual([
      'Settings',
    ]);
    expect(screen.getByText(TEXT.whereDataLives)).toBeTruthy();
    expect(screen.getByText(TEXT.intro)).toBeTruthy();
    expect(screen.getByText(TEXT.aiNotInBuild)).toBeTruthy();
    const bodyText = document.body.textContent ?? '';
    expect(bodyText).not.toMatch(/gateway|openai|api[ _-]?key|provider key/i);
    expect(screen.queryByRole('button', { name: /theme|dark|light/i })).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
  });

  it('requests persistence once per mount and shows the translated denial banner only when denied', async () => {
    const persist = vi.fn(async () => false);
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: { persist },
    });
    const { adapter } = createFakeAdapter();
    renderSettings(adapter);

    const banner = await screen.findByText(TEXT.storageDenied);
    expect(banner.getAttribute('role')).toBe('status');
    expect(persist).toHaveBeenCalledTimes(1);
    expect(
      screen
        .getAllByText(TEXT.storageDenied)
        .filter((node) => node.getAttribute('role') === 'status'),
    ).toHaveLength(1);
  });

  it('shows no banner for granted or unavailable and requests persistence once', async () => {
    const persist = vi.fn(async () => true);
    Object.defineProperty(navigator, 'storage', {
      configurable: true,
      value: { persist },
    });
    const first = createFakeAdapter();
    renderSettings(first.adapter);

    expect(await screen.findByRole('button', { name: TEXT.exportAction })).toBeTruthy();
    expect(screen.queryByText(TEXT.storageDenied)).toBeNull();
    expect(persist).toHaveBeenCalledTimes(1);
    cleanup();

    clearPersist();
    const second = createFakeAdapter();
    renderSettings(second.adapter);
    expect(await screen.findByRole('button', { name: TEXT.exportAction })).toBeTruthy();
    expect(screen.queryByText(TEXT.storageDenied)).toBeNull();
  });
});

describe('AC-F01-7 — loading, empty and error states with Retry', () => {
  it('shows the loading line while settings are read, then the empty line for zero records', async () => {
    let resolveList: (rows: SyncableRecord[]) => void = () => undefined;
    const pending = new Promise<SyncableRecord[]>((resolve) => {
      resolveList = resolve;
    });
    const { adapter } = createFakeAdapter({ list: async () => pending });
    renderSettings(adapter);

    expect(screen.getByText(UI_TRANSLATION_EN.states.loading)).toBeTruthy();
    resolveList([]);

    expect(await screen.findByText(TEXT.settingsEmpty)).toBeTruthy();
    expect(screen.getByRole('button', { name: TEXT.exportAction })).toBeTruthy();
  });

  it('shows the error line without raw error text and recovers on Retry', async () => {
    let fail = true;
    const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );
    const { adapter } = createFakeAdapter({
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
    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });
});

describe('AC-F01-7 — export, import and delete all with a fake adapter', () => {
  it('exports a valid ExportBlob JSON download and shows the success filename', async () => {
    const record = makeSettingsRecord();
    const exportMock = vi.fn(async () => makeExportBlob({ settings: [record] }));
    const { adapter } = createFakeAdapter({ export: exportMock });
    const clicked: { href: string | null; download: string | null }[] = [];
    let capturedBlob: Blob | null = null;
    const createObjectURL = vi.fn((blob: Blob) => {
      capturedBlob = blob;
      return 'blob:settings-test';
    });
    const revokeObjectURL = vi.fn();
    const originalCreate = (URL as unknown as Record<string, unknown>).createObjectURL;
    const originalRevoke = (URL as unknown as Record<string, unknown>).revokeObjectURL;
    const originalClick = HTMLAnchorElement.prototype.click;
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      writable: true,
      value: createObjectURL,
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      writable: true,
      value: revokeObjectURL,
    });
    HTMLAnchorElement.prototype.click = function click(this: HTMLAnchorElement): void {
      clicked.push({ href: this.getAttribute('href'), download: this.getAttribute('download') });
    };

    try {
      renderSettings(adapter);
      fireEvent.click(await screen.findByRole('button', { name: TEXT.exportAction }));

      expect(
        await screen.findByText(
          formatUiText(TEXT.exportSuccess, { filename: TEXT.exportFileName }),
        ),
      ).toBeTruthy();
      expect(exportMock).toHaveBeenCalledTimes(1);
      expect(createObjectURL).toHaveBeenCalledTimes(1);
      expect(revokeObjectURL).toHaveBeenCalledTimes(1);
      expect(clicked).toEqual([{ href: 'blob:settings-test', download: TEXT.exportFileName }]);

      expect(capturedBlob).not.toBeNull();
      const parsed = JSON.parse(await readBlob(capturedBlob as Blob)) as ExportBlob;
      expect(parsed.schemaVersion).toBe(2);
      expect(parsed.exportedAt).toBe(NOW);
      expect(parsed.checksum).toMatch(/^sha256:[0-9a-f]{64}$/);
      expect(parsed.collections.settings).toEqual([record]);
      expect(Object.keys(parsed.collections).sort()).toEqual([...COLLECTION_NAMES].sort());
    } finally {
      if (originalCreate === undefined) {
        delete (URL as unknown as Record<string, unknown>).createObjectURL;
      } else {
        Object.defineProperty(URL, 'createObjectURL', {
          configurable: true,
          writable: true,
          value: originalCreate,
        });
      }
      if (originalRevoke === undefined) {
        delete (URL as unknown as Record<string, unknown>).revokeObjectURL;
      } else {
        Object.defineProperty(URL, 'revokeObjectURL', {
          configurable: true,
          writable: true,
          value: originalRevoke,
        });
      }
      HTMLAnchorElement.prototype.click = originalClick;
    }
  });

  it('shows the empty state for nothing to export and a clear error when export rejects', async () => {
    const empty = createFakeAdapter({ export: async () => makeExportBlob() });
    renderSettings(empty.adapter);
    fireEvent.click(await screen.findByRole('button', { name: TEXT.exportAction }));
    expect(await screen.findByText(TEXT.exportEmpty)).toBeTruthy();
    cleanup();

    const broken = createFakeAdapter({
      export: async () => {
        throw new Error('export failed raw');
      },
    });
    renderSettings(broken.adapter);
    fireEvent.click(await screen.findByRole('button', { name: TEXT.exportAction }));
    expect(await screen.findByText(TEXT.exportFailed)).toBeTruthy();
    expect(document.body.textContent).not.toContain('export failed raw');
  });

  it('imports a chosen export and shows the adapter counts', async () => {
    const importMock = vi.fn(async (): Promise<ImportResult> => ({
      added: 4,
      updated: 3,
      deleted: 2,
      skipped: 1,
    }));
    const { adapter } = createFakeAdapter({ import: importMock });
    renderSettings(adapter);

    const input = await screen.findByLabelText(TEXT.importLabel);
    const blob = makeExportBlob({ settings: [makeSettingsRecord()] });
    await chooseFile(
      input,
      new File([JSON.stringify(blob)], 'export.json', { type: 'application/json' }),
    );

    expect(
      await screen.findByText(
        formatUiText(TEXT.importSuccess, {
          added: '4',
          updated: '3',
          deleted: '2',
          skipped: '1',
        }),
      ),
    ).toBeTruthy();
    expect(importMock).toHaveBeenCalledTimes(1);
    expect(importMock.mock.calls[0]?.[0]).toEqual(blob);
  });

  it('rejects a malformed JSON file and a non-export shape without calling the adapter', async () => {
    for (const file of [
      new File(['{not json'], 'broken.json', { type: 'application/json' }),
      new File([JSON.stringify({ hello: 'world' })], 'other.json', {
        type: 'application/json',
      }),
    ]) {
      const importMock = vi.fn();
      const { adapter, writes } = createFakeAdapter({ import: importMock });
      renderSettings(adapter);
      const input = await screen.findByLabelText(TEXT.importLabel);
      await chooseFile(input, file);
      expect(await screen.findByText(TEXT.importInvalid)).toBeTruthy();
      expect(importMock).not.toHaveBeenCalled();
      expect(writes).toHaveLength(0);
      cleanup();
    }
  });

  it('maps ImportValidationError to invalid and an adapter rejection to failed with no raw text', async () => {
    const validation = createFakeAdapter({
      import: async () => {
        throw new ImportValidationError(['checksum']);
      },
    });
    renderSettings(validation.adapter);
    await chooseFile(
      await screen.findByLabelText(TEXT.importLabel),
      new File([JSON.stringify(makeExportBlob())], 'tampered.json', {
        type: 'application/json',
      }),
    );
    expect(await screen.findByText(TEXT.importInvalid)).toBeTruthy();
    expect(document.body.textContent).not.toContain('checksum');
    cleanup();

    const failed = createFakeAdapter({
      import: async () => {
        throw new Error('disk full raw');
      },
    });
    renderSettings(failed.adapter);
    await chooseFile(
      await screen.findByLabelText(TEXT.importLabel),
      new File([JSON.stringify(makeExportBlob())], 'export.json', {
        type: 'application/json',
      }),
    );
    expect(await screen.findByText(TEXT.importFailed)).toBeTruthy();
    expect(document.body.textContent).not.toContain('disk full raw');
  });

  it('delete-all is a two-step confirm that lists every collection and deletes only live records', async () => {
    const liveSettings = makeSettingsRecord();
    const tombstone = makeSettingsRecord({
      id: '01J000000000000000000000S2',
      deletedAt: NOW,
    });
    const livePlan = makeRecord('01J000000000000000000000P1');
    const rows: Partial<Record<CollectionName, SyncableRecord[]>> = {
      settings: [liveSettings, tombstone],
      plans: [livePlan],
    };
    const listed: CollectionName[] = [];
    const deleted: { collection: CollectionName; id: string }[] = [];
    const exportMock = vi.fn();
    const importMock = vi.fn();
    const { adapter } = createFakeAdapter({
      list: async (collection) => {
        listed.push(collection);
        return [...(rows[collection] ?? [])];
      },
      delete: async (collection, id) => {
        deleted.push({ collection, id });
      },
      export: exportMock,
      import: importMock,
    });
    renderSettings(adapter);

    fireEvent.click(await screen.findByRole('button', { name: TEXT.deleteAction }));
    expect(screen.getByText(TEXT.deleteConfirmQuestion)).toBeTruthy();
    expect(deleted).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: TEXT.deleteCancelAction }));
    expect(screen.queryByText(TEXT.deleteConfirmQuestion)).toBeNull();
    expect(deleted).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: TEXT.deleteAction }));
    fireEvent.click(screen.getByRole('button', { name: TEXT.deleteConfirmAction }));

    expect(await screen.findByText(formatUiText(TEXT.deleteSuccess, { count: '2' }))).toBeTruthy();
    expect([...new Set(listed)].sort()).toEqual([...COLLECTION_NAMES].sort());
    expect(deleted.sort((a, b) => a.id.localeCompare(b.id))).toEqual(
      [
        { collection: 'plans', id: livePlan.id },
        { collection: 'settings', id: liveSettings.id },
      ].sort((a, b) => a.id.localeCompare(b.id)),
    );
    expect(deleted.some((entry) => entry.id === tombstone.id)).toBe(false);
    // Per-record delete is the contract; no export/import shortcut is used.
    expect(exportMock).not.toHaveBeenCalled();
    expect(importMock).not.toHaveBeenCalled();
  });

  it('delete-all shows the empty state on zero records and an error line when delete rejects', async () => {
    const empty = createFakeAdapter({ list: async () => [] });
    renderSettings(empty.adapter);
    fireEvent.click(await screen.findByRole('button', { name: TEXT.deleteAction }));
    fireEvent.click(screen.getByRole('button', { name: TEXT.deleteConfirmAction }));
    expect(await screen.findByText(TEXT.deleteEmpty)).toBeTruthy();
    cleanup();

    const broken = createFakeAdapter({
      list: async () => [makeSettingsRecord()],
      delete: async () => {
        throw new Error('cannot delete raw');
      },
    });
    renderSettings(broken.adapter);
    fireEvent.click(await screen.findByRole('button', { name: TEXT.deleteAction }));
    fireEvent.click(screen.getByRole('button', { name: TEXT.deleteConfirmAction }));
    expect(await screen.findByText(TEXT.deleteFailed)).toBeTruthy();
    expect(document.body.textContent).not.toContain('cannot delete raw');
  });
});

describe('AC-F01-7 — units and timezone persist to UserSettings', () => {
  it('persists imperial units to the stored record and creates a schema-valid default when none exists', async () => {
    const existing = createFakeAdapter({ list: async () => [makeSettingsRecord()] });
    renderSettings(existing.adapter);

    fireEvent.click(await screen.findByRole('radio', { name: TEXT.unitsImperial }));
    fireEvent.click(screen.getByRole('button', { name: TEXT.saveUnits }));

    await waitFor(() => {
      expect(existing.writes).toHaveLength(1);
    });
    expect(existing.writes[0]?.collection).toBe('settings');
    const saved = existing.writes[0]?.record as UserSettings;
    expect(saved.id).toBe(SETTINGS_ID);
    expect(saved.units).toBe('imperial');
    expect(saved.timezone).toBe(TIME_ZONE);
    expect(saved.ai.enabled).toBe(false);
    expect(screen.getByText(TEXT.saveSuccess)).toBeTruthy();
    cleanup();

    const fresh = createFakeAdapter({ list: async () => [] });
    renderSettings(fresh.adapter);

    fireEvent.click(await screen.findByRole('radio', { name: TEXT.unitsImperial }));
    fireEvent.click(screen.getByRole('button', { name: TEXT.saveUnits }));
    await waitFor(() => {
      expect(fresh.writes).toHaveLength(1);
    });
    const created = fresh.writes[0]?.record as UserSettings;
    expect(userSettingsSchema.safeParse(created).success).toBe(true);
    expect(created.units).toBe('imperial');
    expect(created.timezone).toBe(TIME_ZONE);
    expect(created.ai.enabled).toBe(false);
    expect(created.ai.monthlyCallBudget).toBe(20);
  });

  it('shows a translated save error with no raw message when the settings write rejects', async () => {
    const { adapter } = createFakeAdapter({
      list: async () => [makeSettingsRecord()],
      write: async () => {
        throw new Error('write failed raw');
      },
    });
    renderSettings(adapter);

    fireEvent.click(await screen.findByRole('radio', { name: TEXT.unitsImperial }));
    fireEvent.click(screen.getByRole('button', { name: TEXT.saveUnits }));

    expect(await screen.findByText(TEXT.saveFailed)).toBeTruthy();
    expect(document.body.textContent).not.toContain('write failed raw');
  });

  it('persists a valid timezone and rejects an unknown IANA zone or empty value with nothing written', async () => {
    const { adapter, writes } = createFakeAdapter({
      list: async () => [makeSettingsRecord()],
    });
    renderSettings(adapter);

    const input = (await screen.findByLabelText(TEXT.timezoneLabel)) as HTMLInputElement;
    await waitFor(() => {
      expect(input.value).toBe(TIME_ZONE);
    });
    fireEvent.change(input, { target: { value: 'Europe/Berlin' } });
    fireEvent.click(screen.getByRole('button', { name: TEXT.saveTimezone }));
    await waitFor(() => {
      expect(writes).toHaveLength(1);
    });
    expect((writes[0]?.record as UserSettings).timezone).toBe('Europe/Berlin');
    cleanup();

    for (const invalid of ['Mars/Olympus', '']) {
      const rejected = createFakeAdapter({ list: async () => [makeSettingsRecord()] });
      renderSettings(rejected.adapter);
      const field = (await screen.findByLabelText(TEXT.timezoneLabel)) as HTMLInputElement;
      await waitFor(() => {
        expect(field.value).toBe(TIME_ZONE);
      });
      fireEvent.change(field, { target: { value: invalid } });
      fireEvent.click(screen.getByRole('button', { name: TEXT.saveTimezone }));
      expect(await screen.findByText(TEXT.invalidTimezone)).toBeTruthy();
      expect(rejected.writes).toHaveLength(0);
      cleanup();
    }
  });

  it('renders a hostile stored timezone as input text only and stays silent and offline', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const setItem = vi.spyOn(Storage.prototype, 'setItem');
    const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );
    const { adapter } = createFakeAdapter({
      list: async () => [makeSettingsRecord({ timezone: XSS_PAYLOAD })],
    });
    const { container } = renderSettings(adapter);

    const input = (await screen.findByLabelText(TEXT.timezoneLabel)) as HTMLInputElement;
    await waitFor(() => {
      expect(input.value).toBe(XSS_PAYLOAD);
    });
    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('[onerror]')).toBeNull();
    expect(
      fetchMock.mock.calls.every(([url]) => String(url) === '/api/health'),
      'Settings only probes the same-origin health endpoint',
    ).toBe(true);
    expect(setItem).not.toHaveBeenCalled();
    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });
});
