import { activitySchema, type Activity } from '@coach/shared';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { ActivityStore } from './activityStore';
import { ImportPanel } from './ImportPanel';
import { ImportError } from './parse/errors';
import type { ParsedActivity } from './parse/schema';
import { ImportServicesProvider } from './services';
import type { ParseFile } from './workerClient';

const NOW = '2026-01-05T00:00:00.000Z';
const TIME_ZONE = 'Asia/Jakarta';
const DIGEST = 'ab'.repeat(32);
const SIZE_ERROR = 'This file is larger than the 10 MB import limit.';
const CORRUPT_ERROR = 'This file could not be read. It is corrupt or not an activity file.';
const SAVE_SUCCESS = 'Activity saved.';
const SAVE_ERROR = 'The activity could not be saved. Try again.';
const SAVE_LABEL = 'Save activity';

/** Start 23:30 UTC = 06:30 on 2026-01-05 in Asia/Jakarta (UTC+7). */
const PARSED: ParsedActivity = {
  source: 'gpx',
  startTime: '2026-01-04T23:30:00.000Z',
  distanceM: 5_000,
  movingTimeS: 1_800,
  elapsedTimeS: 1_900,
  avgHr: 150,
  maxHr: 165,
  cadence: 80,
  elevationGainM: 40,
  laps: [{ index: 1, distanceM: 1_000, durationS: 360, avgHr: 150 }],
  splitSource: 'laps',
};

const EXISTING: Activity = {
  id: '01J0000000000000000000000A',
  schemaVersion: 1,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  source: 'fit',
  startTime: PARSED.startTime,
  localDate: '2026-01-05',
  distanceM: PARSED.distanceM,
  movingTimeS: PARSED.movingTimeS,
  elapsedTimeS: 1_900,
  avgHr: PARSED.avgHr,
  maxHr: PARSED.maxHr,
  cadence: PARSED.cadence,
  elevationGainM: PARSED.elevationGainM,
  rpe: null,
  painFlag: false,
  note: null,
  plannedSessionId: null,
  fileSha256: DIGEST,
  laps: [{ index: 1, distanceM: 1_000, durationS: 360, avgHr: 150 }],
};

interface FakeStore {
  readonly store: ActivityStore;
  readonly saved: Activity[];
}

function createFakeStore(initial: readonly Activity[] = []): FakeStore {
  const activities = [...initial];
  const saved: Activity[] = [];

  return {
    saved,
    store: {
      listActivities: () => Promise.resolve([...activities]),
      saveActivity: (activity) => {
        saved.push(activity);
        activities.push(activity);
        return Promise.resolve();
      },
      listPlans: () => Promise.resolve([]),
    },
  };
}

function makeFile(name: string, size = 1_024): File {
  const bytes = new Uint8Array(size);
  bytes[0] = 0x3c;

  return new File([bytes], name, { type: 'application/octet-stream' });
}

interface RenderOptions {
  store?: FakeStore;
  parseFile?: ParseFile;
  timeZone?: string;
}

function renderPanel(options: RenderOptions = {}): FakeStore {
  const fake = options.store ?? createFakeStore();
  const parseFile = options.parseFile ?? (() => Promise.resolve(PARSED));

  render(
    <ImportServicesProvider
      value={{
        store: fake.store,
        parseFile,
        now: () => NOW,
        timeZone: options.timeZone ?? TIME_ZONE,
      }}
    >
      <ImportPanel />
    </ImportServicesProvider>,
  );

  return fake;
}

function chooseFile(file: File): void {
  fireEvent.change(screen.getByLabelText('Activity file'), { target: { files: [file] } });
}

async function chooseParsedFile(): Promise<void> {
  chooseFile(makeFile('run.gpx'));

  await screen.findByLabelText('Distance (km)');
}

async function saveActivity(): Promise<void> {
  fireEvent.click(screen.getByRole('button', { name: SAVE_LABEL }));

  await screen.findByText(SAVE_SUCCESS);
}

beforeEach(() => {
  // jsdom has WebCrypto's `getRandomValues` only in some builds and no `subtle` at all, so the
  // import path's two crypto seams are injected: a fixed digest and deterministic ULID bytes.
  vi.stubGlobal('crypto', {
    getRandomValues: (array: Uint8Array): Uint8Array => {
      array.fill(7);
      return array;
    },
    subtle: {
      digest: (): Promise<ArrayBuffer> =>
        Promise.resolve(new Uint8Array(32).fill(0xab).buffer as ArrayBuffer),
    },
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('ImportPanel upload state', () => {
  it('starts idle with a labelled file control and only the manual-entry reveal control', () => {
    renderPanel();

    const input = screen.getByLabelText('Activity file') as HTMLInputElement;

    expect(input.type).toBe('file');
    expect(input.accept).toBe('.fit,.gpx,.tcx');
    // Phase 06 F04 added exactly one control to the idle panel: the manual entry path.
    expect(screen.getAllByRole('button').map((button) => button.textContent)).toStrictEqual([
      'Enter a run manually',
    ]);
    expect(screen.queryAllByRole('link')).toHaveLength(0);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('rejects a file over 10 MiB before parseFile is called', () => {
    const parseFile = vi.fn<ParseFile>();
    renderPanel({ parseFile });

    chooseFile(makeFile('huge.gpx', 10 * 1024 * 1024 + 1));

    expect(screen.getByRole('alert').textContent).toBe(SIZE_ERROR);
    expect(parseFile).not.toHaveBeenCalled();
  });

  it('accepts exactly 10 MiB and continues to the preview', async () => {
    const parseFile = vi.fn<ParseFile>(() => Promise.resolve(PARSED));
    renderPanel({ parseFile });

    chooseFile(makeFile('limit.gpx', 10 * 1024 * 1024));

    expect(await screen.findByLabelText('Distance (km)')).toBeTruthy();
    expect(parseFile).toHaveBeenCalledTimes(1);
  });

  it('shows the bounded corrupt-file error, no preview and no write', async () => {
    const fake = renderPanel({
      parseFile: () => Promise.reject(new ImportError('corrupt')),
    });

    chooseFile(makeFile('broken.gpx'));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe(CORRUPT_ERROR);
    });
    expect(screen.queryByLabelText('Distance (km)')).toBeNull();
    expect(fake.saved).toHaveLength(0);
  });

  it('leaves the panel in a retryable error state after an unexpected parse failure', async () => {
    let fail = true;
    const parseFile: ParseFile = () =>
      fail ? Promise.reject(new Error('worker exploded')) : Promise.resolve(PARSED);

    renderPanel({ parseFile });

    chooseFile(makeFile('run.gpx'));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe(CORRUPT_ERROR);
    });

    fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(screen.getByLabelText('Activity file')).toBeTruthy();

    await chooseParsedFile();
    expect(screen.getByLabelText('Distance (km)')).toBeTruthy();
  });
});

describe('ImportPanel preview and save', () => {
  it('renders the parsed values in labelled, editable controls with read-only laps', async () => {
    renderPanel();

    await chooseParsedFile();

    expect((screen.getByLabelText('Start time') as HTMLInputElement).value).toBe(
      '2026-01-05T06:30',
    );
    expect((screen.getByLabelText('Distance (km)') as HTMLInputElement).value).toBe('5.00');
    expect(
      (screen.getByLabelText('Moving time (mm:ss or h:mm:ss)') as HTMLInputElement).value,
    ).toBe('30:00');
    expect((screen.getByLabelText('Average heart rate (bpm)') as HTMLInputElement).value).toBe(
      '150',
    );
    expect((screen.getByLabelText('Max heart rate (bpm)') as HTMLInputElement).value).toBe('165');
    expect((screen.getByLabelText('Cadence (steps per minute)') as HTMLInputElement).value).toBe(
      '80',
    );
    expect((screen.getByLabelText('Elevation gain (m)') as HTMLInputElement).value).toBe('40');
    expect((screen.getByLabelText('Pain flag') as HTMLInputElement).checked).toBe(false);
    expect(screen.getByText(/1\. 1\.00 km · 6:00 · 150 bpm/)).toBeTruthy();
  });

  it('writes exactly one schema-valid record with the detected source and the file digest', async () => {
    const fake = renderPanel();

    await chooseParsedFile();
    await saveActivity();

    expect(fake.saved).toHaveLength(1);

    const record = fake.saved[0];

    expect(activitySchema.safeParse(record).success).toBe(true);
    expect(record).toMatchObject({
      schemaVersion: 1,
      createdAt: NOW,
      updatedAt: NOW,
      deletedAt: null,
      source: 'gpx',
      startTime: '2026-01-04T23:30:00.000Z',
      localDate: '2026-01-05',
      distanceM: 5_000,
      movingTimeS: 1_800,
      elapsedTimeS: 1_900,
      avgHr: 150,
      maxHr: 165,
      cadence: 80,
      elevationGainM: 40,
      rpe: null,
      painFlag: false,
      note: null,
      plannedSessionId: null,
      fileSha256: DIGEST,
    });
    expect(record?.laps).toStrictEqual(PARSED.laps);
  });

  it('saves exactly what the preview was edited to', async () => {
    const fake = renderPanel();

    await chooseParsedFile();

    fireEvent.change(screen.getByLabelText('Distance (km)'), { target: { value: '6.2' } });
    fireEvent.change(screen.getByLabelText('Moving time (mm:ss or h:mm:ss)'), {
      target: { value: '1:02:03' },
    });
    fireEvent.change(screen.getByLabelText('RPE (1-10)'), { target: { value: '7' } });
    fireEvent.click(screen.getByLabelText('Pain flag'));
    fireEvent.change(screen.getByLabelText('Notes'), { target: { value: 'felt fine' } });

    await saveActivity();

    expect(fake.saved).toHaveLength(1);
    expect(fake.saved[0]).toMatchObject({
      distanceM: 6_200,
      movingTimeS: 3_723,
      rpe: 7,
      painFlag: true,
      note: 'felt fine',
    });
  });

  it('refuses a duplicate file and performs no write', async () => {
    const fake = renderPanel({ store: createFakeStore([EXISTING]) });

    chooseFile(makeFile('again.gpx'));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe(
        'Already imported for 2026-01-05 (5.00 km)',
      );
    });
    expect(screen.queryByLabelText('Distance (km)')).toBeNull();
    expect(fake.saved).toHaveLength(0);
  });

  it('importing the same file twice creates exactly one activity', async () => {
    const fake = renderPanel();

    await chooseParsedFile();
    await saveActivity();
    expect(fake.saved).toHaveLength(1);

    fireEvent.click(screen.getByRole('button', { name: 'Import another' }));
    chooseFile(makeFile('run.gpx'));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe(
        'Already imported for 2026-01-05 (5.00 km)',
      );
    });
    expect(fake.saved).toHaveLength(1);
  });

  it('re-checks similarity on save, so an edit into the window is refused with no write', async () => {
    // 360 s later and 2 % longer: outside the window on import, inside it after the edit below.
    const nearDuplicate: Activity = {
      ...EXISTING,
      id: '01J0000000000000000000000B',
      startTime: '2026-01-04T23:36:00.000Z',
      distanceM: 5_100,
      fileSha256: 'cd'.repeat(32),
    };

    const fake = renderPanel({ store: createFakeStore([nearDuplicate]) });

    await chooseParsedFile();
    expect(screen.queryByRole('alert')).toBeNull();

    fireEvent.change(screen.getByLabelText('Start time'), {
      target: { value: '2026-01-05T06:34' },
    });
    fireEvent.click(screen.getByRole('button', { name: SAVE_LABEL }));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe(
        'Already imported for 2026-01-05 (5.10 km)',
      );
    });
    expect(fake.saved).toHaveLength(0);
  });

  it('reports an adapter write rejection and stays retryable', async () => {
    const store: ActivityStore = {
      listActivities: () => Promise.resolve([]),
      saveActivity: () => Promise.reject(new Error('quota exceeded')),
      listPlans: () => Promise.resolve([]),
    };

    render(
      <ImportServicesProvider
        value={{
          store,
          parseFile: () => Promise.resolve(PARSED),
          now: () => NOW,
          timeZone: TIME_ZONE,
        }}
      >
        <ImportPanel />
      </ImportServicesProvider>,
    );

    await chooseParsedFile();
    fireEvent.click(screen.getByRole('button', { name: SAVE_LABEL }));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toBe(SAVE_ERROR);
    });

    fireEvent.click(screen.getByRole('button', { name: 'Start over' }));
    expect(screen.getByLabelText('Activity file')).toBeTruthy();
  });

  it('blocks save and reports the field when the note exceeds 200 characters', async () => {
    const fake = renderPanel();

    await chooseParsedFile();
    fireEvent.change(screen.getByLabelText('Notes'), { target: { value: 'x'.repeat(201) } });
    fireEvent.click(screen.getByRole('button', { name: SAVE_LABEL }));

    await waitFor(() => {
      expect(screen.getByRole('alert').textContent).toContain('note');
    });
    expect(fake.saved).toHaveLength(0);
  });
});

describe('ImportPanel hygiene', () => {
  it('makes no network call and logs nothing through the whole import', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );

    renderPanel();
    await chooseParsedFile();
    await saveActivity();

    expect(fetchMock).not.toHaveBeenCalled();
    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });

  it('keeps a script payload as text and never renders markup', async () => {
    const fake = renderPanel();
    const payload = '<script>alert(1)</script>';

    await chooseParsedFile();
    fireEvent.change(screen.getByLabelText('Notes'), { target: { value: payload } });

    expect(document.querySelectorAll('script')).toHaveLength(0);
    // The payload stays the textarea's text value; no markup is parsed or rendered.
    expect((screen.getByLabelText('Notes') as HTMLTextAreaElement).value).toBe(payload);
    expect(document.querySelectorAll('[onerror], [onclick]')).toHaveLength(0);

    await saveActivity();
    expect(fake.saved[0]?.note).toBe(payload);
  });

  it('gives every control a 44 px tap target and a label', async () => {
    const { container } = render(
      <ImportServicesProvider
        value={{
          store: createFakeStore().store,
          parseFile: () => Promise.resolve(PARSED),
          now: () => NOW,
          timeZone: TIME_ZONE,
        }}
      >
        <ImportPanel />
      </ImportServicesProvider>,
    );

    await chooseParsedFile();

    const controls = [...container.querySelectorAll('input, textarea, button')];
    expect(controls.length).toBeGreaterThan(0);

    for (const control of controls) {
      const className = control.getAttribute('class') ?? '';

      expect(/\bmin-h-11\b|\bh-11\b/.test(className)).toBe(true);
      expect(className).not.toMatch(/\bw-\[\d+px\]/);

      if (control.tagName !== 'BUTTON') {
        expect(control.id).not.toBe('');
        expect(container.querySelector(`label[for="${control.id}"]`)).not.toBeNull();
      }
    }
  });
});

describe('ImportPanel manual entry (F04)', () => {
  it('reveals the labelled manual form and keeps the file control', () => {
    renderPanel();

    fireEvent.click(screen.getByRole('button', { name: 'Enter a run manually' }));

    expect(screen.getByLabelText('Date and time')).toBeTruthy();
    expect(screen.getByLabelText('Distance (km)')).toBeTruthy();
    expect(screen.getByLabelText('Duration (mm:ss or h:mm:ss)')).toBeTruthy();
    expect(screen.getByLabelText('Average heart rate (bpm)')).toBeTruthy();
    expect(screen.getByLabelText('RPE (1-10)')).toBeTruthy();
    expect(screen.getByLabelText('Pain flag')).toBeTruthy();
    expect(screen.getByLabelText('Notes')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Save run' })).toBeTruthy();
    // The file path is still reachable: both entry points live in one section.
    expect(screen.getByLabelText('Activity file')).toBeTruthy();
  });

  it('saves one manual record through the shared save call, with the resolved planned session', async () => {
    const fake = renderPanel({ store: createFakeStore() });

    fireEvent.click(screen.getByRole('button', { name: 'Enter a run manually' }));
    fireEvent.change(screen.getByLabelText('Date and time'), {
      target: { value: '2026-01-05T06:30' },
    });
    fireEvent.change(screen.getByLabelText('Distance (km)'), { target: { value: '6' } });
    fireEvent.change(screen.getByLabelText('Duration (mm:ss or h:mm:ss)'), {
      target: { value: '36:00' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save run' }));

    await screen.findByText(SAVE_SUCCESS);

    expect(fake.saved).toHaveLength(1);
    expect(fake.saved[0]).toMatchObject({
      source: 'manual',
      fileSha256: null,
      laps: [],
      startTime: '2026-01-04T23:30:00.000Z',
      localDate: '2026-01-05',
      distanceM: 6_000,
      movingTimeS: 2_160,
      plannedSessionId: null,
    });
  });
});
