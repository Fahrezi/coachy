import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { DEMO_SEED, demoDatasetCounts, generateDemoData } from '@coach/shared';
import {
  COLLECTION_NAMES,
  type CollectionName,
  type ExportBlob,
  type ImportResult,
  type StorageAdapter,
  type SyncableRecord,
} from '@coach/storage';

import { AppServicesProvider, type AppServices } from '../app/services';
import { UI_TRANSLATION_EN, formatUiText } from '../ui/translation';
import LoadDemoDataButton from './LoadDemoDataButton';
import { loadDemoData } from './loadDemoData';

const NOW = '2026-12-06T05:00:00.000Z';
const TEXT = UI_TRANSLATION_EN.settings;

const EXPECTED_COUNTS = demoDatasetCounts(
  generateDemoData({ seed: DEMO_SEED, startDate: '2026-09-07', weeks: 12 }),
);
const EXPECTED_STATUS = formatUiText(TEXT.demoDataStatus, {
  weeks: String(EXPECTED_COUNTS.planWeeks),
  activities: String(EXPECTED_COUNTS.activities),
  runReviews: String(EXPECTED_COUNTS.runReviews),
  strengthSessions: String(EXPECTED_COUNTS.strengthSessions),
});
const EXPECTED_WRITE_COUNT =
  EXPECTED_COUNTS.activities +
  EXPECTED_COUNTS.laps +
  EXPECTED_COUNTS.strengthSessions +
  EXPECTED_COUNTS.runReviews +
  EXPECTED_COUNTS.strengthReviews +
  EXPECTED_COUNTS.followUps +
  EXPECTED_COUNTS.weeklyReviews +
  4;

const EXISTING_RECORD: SyncableRecord = {
  id: '01J000000000000000000000B1',
  schemaVersion: 1,
  createdAt: '2026-12-01T00:00:00.000Z',
  updatedAt: '2026-12-01T00:00:00.000Z',
  deletedAt: null,
};

interface MemoryAdapterOptions {
  readonly seed?: Partial<Record<CollectionName, readonly SyncableRecord[]>>;
  readonly failWriteAfter?: number;
  readonly listError?: Error;
  readonly writeError?: Error;
  readonly holdWrites?: boolean;
}

interface MemoryAdapter {
  readonly adapter: StorageAdapter;
  readonly rows: Map<CollectionName, Map<string, SyncableRecord>>;
  readonly writes: { readonly collection: CollectionName; readonly record: SyncableRecord }[];
  readonly deletes: { readonly collection: CollectionName; readonly id: string }[];
  readonly release: () => void;
  readonly resumeWrites: () => void;
}

function createMemoryAdapter(options: MemoryAdapterOptions = {}): MemoryAdapter {
  const rows = new Map<CollectionName, Map<string, SyncableRecord>>();
  for (const name of COLLECTION_NAMES) {
    rows.set(name, new Map((options.seed?.[name] ?? []).map((record) => [record.id, record])));
  }

  const writes: { readonly collection: CollectionName; readonly record: SyncableRecord }[] = [];
  const deletes: { readonly collection: CollectionName; readonly id: string }[] = [];
  let remainingWrites = options.failWriteAfter ?? Number.POSITIVE_INFINITY;
  let releaseGate = (): void => undefined;
  const gate = new Promise<void>((resolve) => {
    releaseGate = () => {
      resolve();
    };
  });

  const read = (async (collection: CollectionName, id?: string) => {
    const table = rows.get(collection) ?? new Map<string, SyncableRecord>();
    if (id === undefined) {
      return [...table.values()];
    }
    return table.get(id) ?? null;
  }) as unknown as StorageAdapter['read'];

  const adapter: StorageAdapter = {
    read,
    write: async (collection, record) => {
      if (options.writeError !== undefined) {
        throw options.writeError;
      }
      if (remainingWrites <= 0) {
        throw new Error('write failed');
      }
      if (options.holdWrites === true) {
        await gate;
      }
      remainingWrites -= 1;
      writes.push({ collection, record });
      rows.get(collection)?.set(record.id, record);
    },
    list: async (collection, query) => {
      if (options.listError !== undefined) {
        throw options.listError;
      }
      const all = [...(rows.get(collection)?.values() ?? [])];
      return query?.limit === undefined ? all : all.slice(0, query.limit);
    },
    delete: async (collection, id) => {
      deletes.push({ collection, id });
      rows.get(collection)?.delete(id);
    },
    export: async (): Promise<ExportBlob> => {
      const collections = {} as Record<CollectionName, SyncableRecord[]>;
      for (const name of COLLECTION_NAMES) {
        collections[name] = [...(rows.get(name)?.values() ?? [])];
      }
      return {
        schemaVersion: 2,
        exportedAt: NOW,
        checksum: `sha256:${'0'.repeat(64)}`,
        collections,
      };
    },
    import: async (): Promise<ImportResult> => ({ added: 0, updated: 0, deleted: 0, skipped: 0 }),
    onChange: () => () => undefined,
  };

  return {
    adapter,
    rows,
    writes,
    deletes,
    release: () => releaseGate(),
    resumeWrites: () => {
      remainingWrites = Number.POSITIVE_INFINITY;
    },
  };
}

function servicesFor(adapter: StorageAdapter): AppServices {
  return { adapter, now: () => NOW, timeZone: 'Asia/Jakarta' };
}

const RESET_BUTTON = 'Reset demo plan';
const RESET_CONFIRM =
  'Reset the demo plan? This deletes all local data on this device and reloads the 12-week sample.';
const RESET_CONFIRM_BUTTON = 'Yes, reset demo plan';
const RESET_CANCEL_BUTTON = 'Cancel reset';
const RESET_SUCCESS = 'Demo plan reset.';
const RESET_ERROR = 'The demo plan could not be reset. Try again.';

function sizesOf(memory: MemoryAdapter): Record<CollectionName, number> {
  const sizes = {} as Record<CollectionName, number>;
  for (const name of COLLECTION_NAMES) {
    sizes[name] = memory.rows.get(name)?.size ?? 0;
  }
  return sizes;
}

function renderButton(adapter: StorageAdapter) {
  return render(<LoadDemoDataButton services={servicesFor(adapter)} />);
}

function renderDevToolsButton(adapter: StorageAdapter) {
  return render(<LoadDemoDataButton services={servicesFor(adapter)} devTools />);
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('LoadDemoDataButton — section, label and honest copy (REQ-F02-1, REQ-F02-8)', () => {
  it('renders the Demo data heading, the honest intro and the Load demo data button', () => {
    const memory = createMemoryAdapter();
    renderButton(memory.adapter);

    const heading = screen.getByRole('heading', { level: 2, name: TEXT.demoDataHeading });
    expect(heading.textContent).toBe('Demo data');
    expect(heading.className).toContain('text-[var(--foreground)]');
    expect(screen.getByText(TEXT.demoDataIntro)).toBeTruthy();
    expect(screen.getByText(TEXT.demoDataIntro).className).toContain(
      'text-[var(--muted-foreground)]',
    );
    expect(TEXT.demoDataIntro).toContain('12 weeks');
    expect(TEXT.demoDataIntro).toContain('nothing leaves the device');

    const button = screen.getByRole('button', { name: TEXT.demoDataButton });
    expect(button.textContent).toBe('Load demo data');
    expect(button.tagName).toBe('BUTTON');
    expect(button.getAttribute('type')).toBe('button');
    expect(button.tabIndex).toBeGreaterThanOrEqual(0);
    expect(button.getAttribute('tabindex')).not.toBe('-1');
    expect(screen.getByRole('status').textContent).toBe('');
  });

  it('keeps a 44 px, 375 px-safe, dark-mode button with no theme toggle or stored preference', () => {
    const memory = createMemoryAdapter();
    const { container } = renderButton(memory.adapter);

    const button = screen.getByRole('button', { name: TEXT.demoDataButton }) as HTMLButtonElement;
    expect(button.className).toContain('min-h-11');
    expect(button.className).toContain('w-full');
    expect(button.className).toContain('sm:w-auto');
    expect(button.className).toContain('border-[var(--input)]');
    button.focus();
    expect(document.activeElement).toBe(button);

    expect(container.querySelectorAll('[role="button"]:not(button)')).toHaveLength(0);
    expect(screen.queryByRole('checkbox')).toBeNull();
    expect(screen.queryByRole('combobox')).toBeNull();
    expect(screen.queryByRole('button', { name: /theme|dark mode|light mode/i })).toBeNull();
    expect(container.querySelector('[style*="width"]')).toBeNull();
    expect(container.querySelector('script')).toBeNull();
    for (const control of Array.from(
      container.querySelectorAll<HTMLElement>('button, a, input, select, textarea'),
    )) {
      expect(control.getAttribute('tabindex')).not.toBe('-1');
    }
    for (const element of Array.from(container.querySelectorAll<HTMLElement>('button'))) {
      expect(element.className).toContain('min-h-11');
    }
  });

  it('takes the injected services from the provider when no prop is passed', async () => {
    const memory = createMemoryAdapter();
    render(
      <AppServicesProvider services={servicesFor(memory.adapter)}>
        <LoadDemoDataButton />
      </AppServicesProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: TEXT.demoDataButton }));

    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toBe(EXPECTED_STATUS);
    });
    expect(memory.writes).toHaveLength(EXPECTED_WRITE_COUNT);
  });
});

describe('LoadDemoDataButton — empty store loads in one click (REQ-F02-4, AC-F02-4, AC-F02-7)', () => {
  it('writes the dataset through the adapter and reports the counts in a status line', async () => {
    const memory = createMemoryAdapter();
    renderButton(memory.adapter);

    fireEvent.click(screen.getByRole('button', { name: TEXT.demoDataButton }));

    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toBe(EXPECTED_STATUS);
    });
    expect(EXPECTED_STATUS).toBe(
      'Loaded 12 weeks: 20 activities, 22 run reviews, 36 strength sessions.',
    );
    expect(memory.writes).toHaveLength(EXPECTED_WRITE_COUNT);
    expect(memory.rows.get('activities')?.size).toBe(EXPECTED_COUNTS.activities);
    expect(memory.rows.get('settings')?.size).toBe(1);
    expect(screen.queryByText(TEXT.demoDataError)).toBeNull();
    expect(screen.queryByText(TEXT.demoDataConfirm)).toBeNull();
    // The counts stay visible.
    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toBe(EXPECTED_STATUS);
    });
  });

  it('disables the button and reports progress while loading, starting no second load', async () => {
    const memory = createMemoryAdapter({ holdWrites: true });
    renderButton(memory.adapter);

    fireEvent.click(screen.getByRole('button', { name: TEXT.demoDataButton }));

    await waitFor(() => {
      const button = screen.getByRole('button', {
        name: TEXT.demoDataButton,
      }) as HTMLButtonElement;
      expect(button.disabled).toBe(true);
    });
    expect(screen.getByRole('status').textContent).toBe(UI_TRANSLATION_EN.states.loading);

    fireEvent.click(screen.getByRole('button', { name: TEXT.demoDataButton }));
    memory.release();

    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toBe(EXPECTED_STATUS);
    });
    expect(memory.writes).toHaveLength(EXPECTED_WRITE_COUNT);
  });

  it('a second load goes through the confirmation and adds no duplicate record', async () => {
    const memory = createMemoryAdapter();
    renderButton(memory.adapter);

    fireEvent.click(screen.getByRole('button', { name: TEXT.demoDataButton }));
    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toBe(EXPECTED_STATUS);
    });
    const sizesAfterFirst = sizesOf(memory);

    fireEvent.click(screen.getByRole('button', { name: TEXT.demoDataButton }));
    expect(await screen.findByText(TEXT.demoDataConfirm)).toBeTruthy();
    expect(memory.writes).toHaveLength(EXPECTED_WRITE_COUNT);

    fireEvent.click(screen.getByRole('button', { name: TEXT.demoDataConfirmButton }));

    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toBe(EXPECTED_STATUS);
    });
    expect(sizesOf(memory)).toStrictEqual(sizesAfterFirst);
  });
});

describe('LoadDemoDataButton — the two-step confirm on a non-empty store (REQ-F02-5, AC-F02-5)', () => {
  it('only reveals the confirmation on the first click and Cancel writes nothing', async () => {
    const memory = createMemoryAdapter({ seed: { settings: [EXISTING_RECORD] } });
    renderButton(memory.adapter);

    fireEvent.click(screen.getByRole('button', { name: TEXT.demoDataButton }));

    expect(await screen.findByText(TEXT.demoDataConfirm)).toBeTruthy();
    expect(screen.getByText(TEXT.demoDataConfirm).getAttribute('role')).toBe('alert');
    const confirm = screen.getByRole('button', { name: TEXT.demoDataConfirmButton });
    const cancel = screen.getByRole('button', { name: TEXT.demoDataCancel });
    expect(confirm.textContent).toBe('Load anyway');
    expect(cancel.textContent).toBe('Cancel');
    for (const element of [confirm, cancel]) {
      expect(element.getAttribute('type')).toBe('button');
      expect(element.className).toContain('min-h-11');
      expect(element.className).toContain('border');
    }
    expect(confirm.className).toContain('border-[var(--warning-border)]');
    expect(cancel.className).toContain('border-[var(--input)]');
    expect(memory.writes).toHaveLength(0);
    expect(memory.rows.get('settings')?.get(EXISTING_RECORD.id)).toStrictEqual(EXISTING_RECORD);

    fireEvent.click(cancel);

    expect(screen.queryByText(TEXT.demoDataConfirm)).toBeNull();
    expect(screen.getByRole('button', { name: TEXT.demoDataButton })).toBeTruthy();
    expect(memory.writes).toHaveLength(0);
    expect(memory.rows.get('settings')?.get(EXISTING_RECORD.id)).toStrictEqual(EXISTING_RECORD);
  });

  it('takes the confirmation path when only a settings row exists, and Load anyway writes', async () => {
    const memory = createMemoryAdapter({ seed: { settings: [EXISTING_RECORD] } });
    renderButton(memory.adapter);

    fireEvent.click(screen.getByRole('button', { name: TEXT.demoDataButton }));
    expect(await screen.findByText(TEXT.demoDataConfirm)).toBeTruthy();
    expect(memory.writes).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: TEXT.demoDataConfirmButton }));

    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toBe(EXPECTED_STATUS);
    });
    expect(memory.writes).toHaveLength(EXPECTED_WRITE_COUNT);
    // The existing settings row is kept beside the demo settings record.
    expect(memory.rows.get('settings')?.get(EXISTING_RECORD.id)).toStrictEqual(EXISTING_RECORD);
    expect(memory.rows.get('settings')?.size).toBe(2);
    expect(screen.queryByText(TEXT.demoDataConfirm)).toBeNull();
  });

  it('loads directly when only a non-written collection holds a record and never touches it', async () => {
    // REQ-F02-5: the guard reads the ten collections the loader writes; `advice` is not one.
    const memory = createMemoryAdapter({ seed: { advice: [EXISTING_RECORD] } });
    renderButton(memory.adapter);

    fireEvent.click(screen.getByRole('button', { name: TEXT.demoDataButton }));

    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toBe(EXPECTED_STATUS);
    });
    expect(screen.queryByText(TEXT.demoDataConfirm)).toBeNull();
    expect(memory.writes.some((call) => call.collection === 'advice')).toBe(false);
    expect(memory.rows.get('advice')?.get(EXISTING_RECORD.id)).toStrictEqual(EXISTING_RECORD);
    expect(memory.rows.get('advice')?.size).toBe(1);
  });

  it('renders a hostile stored field as text only, never as markup', async () => {
    const hostile = {
      ...EXISTING_RECORD,
      note: '<script>alert(1)</script>',
    } as unknown as SyncableRecord;
    const memory = createMemoryAdapter({ seed: { activities: [hostile] } });
    const { container } = renderButton(memory.adapter);

    fireEvent.click(screen.getByRole('button', { name: TEXT.demoDataButton }));

    expect(await screen.findByText(TEXT.demoDataConfirm)).toBeTruthy();
    expect(container.querySelector('script')).toBeNull();
    expect(container.textContent ?? '').not.toContain('<script>');
    expect(memory.writes).toHaveLength(0);
  });
});

describe('LoadDemoDataButton — failures (REQ-F02-6, AC-F02-7)', () => {
  it('shows the fixed error line on a failing read, writes nothing and logs nothing', async () => {
    const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );
    const memory = createMemoryAdapter({ listError: new Error('storage offline') });
    renderButton(memory.adapter);

    fireEvent.click(screen.getByRole('button', { name: TEXT.demoDataButton }));

    const errorLine = await screen.findByText(TEXT.demoDataError);
    expect(errorLine.textContent).toBe('Demo data was not loaded. Try again.');
    expect(errorLine.getAttribute('role')).toBe('alert');
    expect(errorLine.className).toContain('text-[var(--danger)]');
    expect(document.body.textContent).not.toContain('storage offline');
    expect(memory.writes).toHaveLength(0);
    expect(screen.getByRole('status').textContent).toBe('');
    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });

  it('shows the fixed error line on a failing write and a retry adds no duplicate', async () => {
    const clean = createMemoryAdapter();
    await loadDemoData(servicesFor(clean.adapter));

    const memory = createMemoryAdapter({ failWriteAfter: 5 });
    renderButton(memory.adapter);

    fireEvent.click(screen.getByRole('button', { name: TEXT.demoDataButton }));

    expect((await screen.findByText(TEXT.demoDataError)).textContent).toBe(TEXT.demoDataError);
    expect(document.body.textContent).not.toContain('write failed');
    expect(memory.writes).toHaveLength(5);

    memory.resumeWrites();
    fireEvent.click(screen.getByRole('button', { name: TEXT.demoDataButton }));
    expect(await screen.findByText(TEXT.demoDataConfirm)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: TEXT.demoDataConfirmButton }));

    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toBe(EXPECTED_STATUS);
    });
    expect(screen.queryByText(TEXT.demoDataError)).toBeNull();
    expect(sizesOf(memory)).toStrictEqual(sizesOf(clean));
  });

  it('makes no network call and logs nothing on a successful load', async () => {
    const fetchMock = vi.fn(() => {
      throw new Error('network is not allowed');
    });
    vi.stubGlobal('fetch', fetchMock);
    const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );
    const memory = createMemoryAdapter();
    renderButton(memory.adapter);

    fireEvent.click(screen.getByRole('button', { name: TEXT.demoDataButton }));

    await waitFor(() => {
      expect(screen.getByRole('status').textContent).toBe(EXPECTED_STATUS);
    });
    expect(fetchMock).not.toHaveBeenCalled();
    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });
});

describe('LoadDemoDataButton — dev-only Reset demo plan', () => {
  it('renders no reset control without the devTools flag', () => {
    const memory = createMemoryAdapter();
    renderButton(memory.adapter);

    expect(screen.queryByRole('button', { name: RESET_BUTTON })).toBeNull();
    expect(screen.queryByText(RESET_CONFIRM)).toBeNull();
  });

  it('renders no reset control when devTools is false', () => {
    const memory = createMemoryAdapter();
    render(
      <LoadDemoDataButton services={servicesFor(memory.adapter)} devTools={false} />,
    );

    expect(screen.queryByRole('button', { name: RESET_BUTTON })).toBeNull();
  });

  it('confirms first, cancels safely, then clears every collection and reloads the demo plan', async () => {
    const memory = createMemoryAdapter({
      seed: {
        activities: [EXISTING_RECORD],
        advice: [EXISTING_RECORD],
      },
    });
    renderDevToolsButton(memory.adapter);

    fireEvent.click(screen.getByRole('button', { name: RESET_BUTTON }));

    expect(await screen.findByText(RESET_CONFIRM)).toBeTruthy();
    expect(memory.deletes).toHaveLength(0);
    expect(memory.writes).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: RESET_CANCEL_BUTTON }));

    expect(screen.queryByText(RESET_CONFIRM)).toBeNull();
    expect(memory.deletes).toHaveLength(0);

    fireEvent.click(screen.getByRole('button', { name: RESET_BUTTON }));
    fireEvent.click(await screen.findByRole('button', { name: RESET_CONFIRM_BUTTON }));

    expect(await screen.findByText(RESET_SUCCESS)).toBeTruthy();
    expect(await screen.findByText(EXPECTED_STATUS)).toBeTruthy();
    expect(memory.deletes).toStrictEqual([
      { collection: 'activities', id: EXISTING_RECORD.id },
      { collection: 'advice', id: EXISTING_RECORD.id },
    ]);
    expect(memory.rows.get('activities')?.size).toBe(EXPECTED_COUNTS.activities);
    expect(memory.rows.get('advice')?.size).toBe(0);
    expect(memory.writes).toHaveLength(EXPECTED_WRITE_COUNT);
  });

  it('shows a fixed error and leaks no raw detail when reset fails', async () => {
    const memory = createMemoryAdapter({ listError: new Error('storage offline') });
    renderDevToolsButton(memory.adapter);

    fireEvent.click(screen.getByRole('button', { name: RESET_BUTTON }));
    fireEvent.click(await screen.findByRole('button', { name: RESET_CONFIRM_BUTTON }));

    const errorLine = await screen.findByText(RESET_ERROR);
    expect(errorLine.getAttribute('role')).toBe('alert');
    expect(document.body.textContent).not.toContain('storage offline');
    expect(memory.deletes).toHaveLength(0);
    expect(memory.writes).toHaveLength(0);
  });
});
