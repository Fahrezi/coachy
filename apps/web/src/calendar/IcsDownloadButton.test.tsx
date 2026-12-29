import type { Plan, UserSettings } from '@coach/shared';
import {
  COLLECTION_NAMES,
  type CollectionName,
  type ExportBlob,
  type StorageAdapter,
  type SyncableRecord,
} from '@coach/storage';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { AppServices } from '../app/services';
import { UI_TRANSLATION_EN } from '../ui/translation';
import { IcsDownloadButton } from './IcsDownloadButton';

const TEXT = UI_TRANSLATION_EN.calendar;
const NOW = '2026-12-24T14:16:13+07:00';
const RECORD_TIME = '2026-12-24T07:16:13.000Z';

const PLAN: Plan = {
  id: '01J000000000000000000000P1',
  schemaVersion: 1,
  createdAt: RECORD_TIME,
  updatedAt: RECORD_TIME,
  deletedAt: null,
  templateId: 'template',
  version: 1,
  inputHash: 'hash',
  weeks: [
    {
      weekNo: 1,
      phase: 'base',
      startDate: '2026-12-21',
      plannedKm: 10,
      isRecovery: false,
      sessions: [
        {
          id: '01J000000000000000000000S1',
          weekNo: 1,
          day: 'tue',
          date: '2026-12-22',
          slot: 'quality',
          kind: 'interval',
          title: 'Intervals',
          plannedDistanceM: 10_000,
          targets: [{ label: 'tempo', paceSecPerKm: 360 }],
          strengthTemplate: null,
          templateSessionId: null,
        },
      ],
    },
  ],
};

const SETTINGS: UserSettings = {
  id: '01J000000000000000000000X1',
  schemaVersion: 1,
  createdAt: RECORD_TIME,
  updatedAt: RECORD_TIME,
  deletedAt: null,
  timezone: 'Asia/Jakarta',
  units: 'metric',
  defaultSessionTimes: { quality: '05:30', long: '05:00', strength: '18:00' },
  ai: { enabled: false, monthlyCallBudget: 20 },
};

function collections(): Record<CollectionName, SyncableRecord[]> {
  const empty = {} as Record<CollectionName, SyncableRecord[]>;
  for (const name of COLLECTION_NAMES) {
    empty[name] = [];
  }
  return empty;
}

function servicesWith(
  rows: Partial<Record<CollectionName, readonly unknown[]>>,
  options: { readonly failList?: boolean } = {},
): AppServices {
  const adapter: StorageAdapter = {
    read: (async () => null) as unknown as StorageAdapter['read'],
    write: async () => undefined,
    list: async (collection) => {
      if (options.failList === true) {
        throw new Error('storage offline');
      }
      return [...(rows[collection] ?? [])] as SyncableRecord[];
    },
    delete: async () => undefined,
    export: async (): Promise<ExportBlob> => ({
      schemaVersion: 2,
      exportedAt: NOW,
      checksum: `sha256:${'0'.repeat(64)}`,
      collections: collections(),
    }),
    import: async () => ({ added: 0, updated: 0, deleted: 0, skipped: 0 }),
    onChange: () => () => undefined,
  };

  return { adapter, now: () => NOW, timeZone: 'Asia/Jakarta' };
}

function installObjectUrl(available = true): {
  create: ReturnType<typeof vi.fn>;
  revoke: ReturnType<typeof vi.fn>;
} {
  const create = vi.fn((blob: Blob) => {
    expect(blob).toBeInstanceOf(Blob);
    return 'blob:ics-test';
  });
  const revoke = vi.fn();
  Object.defineProperty(URL, 'createObjectURL', {
    configurable: true,
    writable: true,
    value: available ? create : undefined,
  });
  Object.defineProperty(URL, 'revokeObjectURL', {
    configurable: true,
    writable: true,
    value: revoke,
  });
  return { create, revoke };
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('IcsDownloadButton', () => {
  it('shows the no-plan hint and disables the button when no plan is stored', async () => {
    render(<IcsDownloadButton services={servicesWith({ settings: [SETTINGS] })} />);

    const button = await screen.findByRole('button', { name: TEXT.button });
    await waitFor(() => {
      expect((button as HTMLButtonElement).disabled).toBe(true);
    });
    expect(screen.getByText(TEXT.noPlan)).toBeTruthy();
    const describedBy = button.getAttribute('aria-describedby');
    expect(describedBy).not.toBeNull();
    expect(document.getElementById(describedBy ?? '')?.textContent).toBe(TEXT.noPlan);
    expect(button.className).toContain('min-h-11');
    expect(button.className).toContain('border-[var(--input)]');
  });

  it('downloads the generated file on click and shows the saved status', async () => {
    const { create, revoke } = installObjectUrl();
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);

    render(<IcsDownloadButton services={servicesWith({ plans: [PLAN], settings: [SETTINGS] })} />);

    const button = await screen.findByRole('button', { name: TEXT.button });
    expect(button.getAttribute('aria-describedby')).not.toBeNull();
    expect(screen.getByText(TEXT.hint)).toBeTruthy();
    fireEvent.click(button);

    expect(await screen.findByText(TEXT.saved)).toBeTruthy();
    expect(screen.getByText(TEXT.saved).getAttribute('role')).toBe('status');
    expect(create).toHaveBeenCalledTimes(1);
    expect(revoke).toHaveBeenCalledWith('blob:ics-test');
    expect(click).toHaveBeenCalledTimes(1);
    const blob = create.mock.calls[0]?.[0] as Blob;
    expect(blob.type).toBe('text/calendar;charset=utf-8');
  });

  it('renders the error state with Retry on a read failure and never a raw message', async () => {
    const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );

    render(<IcsDownloadButton services={servicesWith({}, { failList: true })} />);

    expect(await screen.findByText(TEXT.error)).toBeTruthy();
    expect(document.body.textContent).not.toContain('storage offline');
    expect(screen.getByRole('button', { name: TEXT.retry })).toBeTruthy();
    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });

  it('shows the error state when the browser has no object-URL API', async () => {
    installObjectUrl(false);

    render(<IcsDownloadButton services={servicesWith({ plans: [PLAN], settings: [SETTINGS] })} />);

    fireEvent.click(await screen.findByRole('button', { name: TEXT.button }));

    expect(await screen.findByText(TEXT.error)).toBeTruthy();
    expect(screen.queryByText(TEXT.saved)).toBeNull();
  });

  it('shows the error state for an invalid stored timezone instead of crashing', async () => {
    render(
      <IcsDownloadButton
        services={servicesWith({
          plans: [PLAN],
          settings: [{ ...SETTINGS, timezone: 'Mars/Olympus' }],
        })}
      />,
    );

    expect(await screen.findByText(TEXT.error)).toBeTruthy();
    expect(screen.getByRole('button', { name: TEXT.retry })).toBeTruthy();
  });

  it('is an error state when no provider or services are available', async () => {
    render(<IcsDownloadButton />);

    expect(await screen.findByText(TEXT.error)).toBeTruthy();
  });
});
