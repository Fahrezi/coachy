import { activitySchema, type Activity, type Plan } from '@coach/shared';
import {
  COLLECTION_NAMES,
  type CollectionName,
  type StorageAdapter,
  type SyncableRecord,
} from '@coach/storage';
import type { ReactElement } from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { AppServices } from '../app/services';
import type { ActivityStore } from '../import/activityStore';
import PlanPage from './PlanPage';

/** 00:00Z on 2026-01-05 is 07:00 on the same day in Asia/Jakarta (UTC+7). */
const NOW = '2026-01-05T00:00:00.000Z';
const TIME_ZONE = 'Asia/Jakarta';

const PAST_SESSION_ID = '01J000000000000000000000AA';
const TODAY_SESSION_ID = '01J000000000000000000000BB';

const PLAN: Plan = {
  id: '01J000000000000000000000CC',
  schemaVersion: 1,
  createdAt: NOW,
  updatedAt: NOW,
  deletedAt: null,
  templateId: 'template',
  version: 1,
  inputHash: 'hash',
  weeks: [
    {
      weekNo: 1,
      phase: 'build',
      startDate: '2026-01-04',
      plannedKm: 20,
      isRecovery: false,
      sessions: [
        {
          id: PAST_SESSION_ID,
          weekNo: 1,
          day: 'sun',
          date: '2026-01-04',
          slot: 'long',
          kind: 'long',
          title: 'Long run',
          plannedDistanceM: 10_000,
          targets: [],
          strengthTemplate: null,
          templateSessionId: null,
        },
        {
          id: TODAY_SESSION_ID,
          weekNo: 1,
          day: 'mon',
          date: '2026-01-05',
          slot: 'quality',
          kind: 'interval',
          title: 'Intervals',
          plannedDistanceM: 10_000,
          targets: [],
          strengthTemplate: null,
          templateSessionId: null,
        },
      ],
    },
  ],
};

interface FakeStore {
  readonly store: ActivityStore;
  readonly saved: Activity[];
  readonly plans: Plan[];
}

function createFakeStore(
  initial: { activities?: readonly Activity[]; plans?: readonly Plan[] } = {},
): FakeStore {
  const activities = [...(initial.activities ?? [])];
  const plans = [...(initial.plans ?? [])];
  const saved: Activity[] = [];

  return {
    saved,
    plans,
    store: {
      listActivities: () => Promise.resolve([...activities]),
      saveActivity: (activity) => {
        saved.push(activity);
        activities.push(activity);
        return Promise.resolve();
      },
      listPlans: () => Promise.resolve([...plans]),
    },
  };
}

function appServicesFor(fake: FakeStore): AppServices {
  const emptyCollections = {} as Record<CollectionName, SyncableRecord[]>;

  for (const name of COLLECTION_NAMES) {
    emptyCollections[name] = [];
  }

  const defaultRead = (async () => null) as unknown as StorageAdapter['read'];
  const adapter: StorageAdapter = {
    read: defaultRead,
    write: async () => undefined,
    list: async (collection) => {
      if (collection === 'plans') {
        return (await fake.store.listPlans()) as unknown as SyncableRecord[];
      }
      if (collection === 'activities') {
        return (await fake.store.listActivities()) as unknown as SyncableRecord[];
      }
      return [];
    },
    delete: async () => undefined,
    export: async () => ({
      schemaVersion: 2,
      exportedAt: NOW,
      checksum: `sha256:${'0'.repeat(64)}`,
      collections: emptyCollections,
    }),
    import: async () => ({ added: 0, updated: 0, deleted: 0, skipped: 0 }),
    onChange: () => () => undefined,
  };

  return { adapter, now: () => NOW, timeZone: TIME_ZONE };
}

function importServicesFor(fake: FakeStore) {
  return {
    store: fake.store,
    parseFile: () => Promise.reject(new Error('unused in this suite')),
    now: () => NOW,
    timeZone: TIME_ZONE,
  };
}

function renderPlanPage(fake: FakeStore): void {
  render(<PlanPage appServices={appServicesFor(fake)} services={importServicesFor(fake)} />);
}

function LocationProbe(): ReactElement {
  const location = useLocation();
  return <p data-testid="location">{location.search}</p>;
}

/** Open the manual entry path (REQ-F04-1: one reveal control while it is closed). */
function openManualEntry(): void {
  fireEvent.click(screen.getByRole('button', { name: 'Enter a run manually' }));
}

function type(label: string, value: string): void {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function submitManualEntry(fields: {
  startTime: string;
  distanceKm: string;
  duration: string;
}): void {
  openManualEntry();
  type('Date and time', fields.startTime);
  type('Distance (km)', fields.distanceKm);
  type('Duration (mm:ss or h:mm:ss)', fields.duration);
  fireEvent.click(screen.getByRole('button', { name: 'Save run' }));
}

function rowTexts(): string[] {
  return screen.queryAllByRole('listitem').map((row) => row.textContent ?? '');
}

beforeEach(() => {
  vi.stubGlobal('crypto', {
    getRandomValues: (array: Uint8Array): Uint8Array => {
      array.fill(7);
      return array;
    },
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('PlanPage — page contract (REQ-F04-1)', () => {
  it('keeps one h1 "Plan", no main and no table, with the weeks and the import section', async () => {
    renderPlanPage(createFakeStore({ plans: [PLAN] }));

    expect(
      screen.getAllByRole('heading', { level: 1 }).map((heading) => heading.textContent),
    ).toEqual(['Plan']);
    expect(document.querySelectorAll('main')).toHaveLength(0);
    expect(document.querySelectorAll('table')).toHaveLength(0);
    expect(await screen.findByRole('heading', { name: 'Week 1' })).toBeTruthy();
    // The import panel, the manual form and the plan weeks are all on this one route.
    expect(screen.getByLabelText('Activity file')).toBeTruthy();
    openManualEntry();
    expect(screen.getByLabelText('Date and time')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Import an activity' })).toBeTruthy();
  });

  it('opens a session detail inline with its targets and review link', async () => {
    renderPlanPage(createFakeStore({ plans: [PLAN] }));

    const button = await screen.findByRole('button', { name: /Intervals/ });
    fireEvent.click(button);

    expect(screen.getByText('Kind: interval')).toBeTruthy();
    expect(screen.getByText('Target paces')).toBeTruthy();
    expect(screen.getByText('No target paces for this session.')).toBeTruthy();
    const reviewLink = screen.getByRole('link', { name: 'Log run review' });
    expect(reviewLink.getAttribute('href')).toBe(`/reviews?review=${TODAY_SESSION_ID}`);
  });
});

describe('PlanPage — missed is derived on read (REQ-F04-8)', () => {
  it('shows a past run session as Missed and today as Planned without any write', async () => {
    const fake = createFakeStore({ plans: [PLAN] });

    renderPlanPage(fake);

    await waitFor(() => {
      expect(rowTexts()).toHaveLength(2);
    });

    const rows = rowTexts();

    expect(rows[0]).toContain('Sun, 4 Jan 2026');
    expect(rows[0]).toContain('Missed');
    expect(rows[1]).toContain('Mon, 5 Jan 2026');
    expect(rows[1]).toContain('Planned');
    expect(fake.saved).toHaveLength(0);
  });

  it('shows the empty state with the onboarding link when no plan exists yet', async () => {
    renderPlanPage(createFakeStore());

    expect(
      await screen.findByText('No plan yet. Finish onboarding to generate your plan.'),
    ).toBeTruthy();
    const link = screen.getByRole('link', { name: 'Open onboarding' });
    expect(link.getAttribute('href')).toBe('/onboarding');
  });
});

describe('PlanPage — manual save writes exactly one activity (REQ-F04-2)', () => {
  it('stores the manual record with the resolved planned session and re-derives the statuses', async () => {
    const fake = createFakeStore({ plans: [PLAN] });
    const planBefore = structuredClone(PLAN);

    renderPlanPage(fake);

    await waitFor(() => {
      expect(rowTexts()).toHaveLength(2);
    });

    submitManualEntry({ startTime: '2026-01-05T06:30', distanceKm: '8', duration: '40:00' });

    expect(await screen.findByText('Activity saved.')).toBeTruthy();

    expect(fake.saved).toHaveLength(1);

    const record = fake.saved[0] as Activity;

    expect(activitySchema.safeParse(record).success).toBe(true);
    expect(record).toMatchObject({
      schemaVersion: 1,
      source: 'manual',
      startTime: '2026-01-04T23:30:00.000Z',
      localDate: '2026-01-05',
      distanceM: 8_000,
      movingTimeS: 2_400,
      fileSha256: null,
      laps: [],
      plannedSessionId: TODAY_SESSION_ID,
    });

    // 8 000 m of a 10 000 m session is 80 %: the row flips to Done after the save.
    await waitFor(() => {
      expect(rowTexts()[1]).toContain('Done');
    });
    expect(rowTexts()[0]).toContain('Missed');

    // No plan record was mutated to carry the status (DR-75 item 4).
    expect(fake.plans[0]).toStrictEqual(planBefore);
  });

  it('refuses a duplicate manual entry and writes nothing', async () => {
    const existing: Activity = {
      id: '01J000000000000000000000EX',
      schemaVersion: 1,
      createdAt: NOW,
      updatedAt: NOW,
      deletedAt: null,
      source: 'manual',
      startTime: '2026-01-04T23:30:00.000Z',
      localDate: '2026-01-05',
      distanceM: 5_000,
      movingTimeS: 1_800,
      avgHr: null,
      maxHr: null,
      cadence: null,
      elevationGainM: null,
      rpe: null,
      painFlag: false,
      note: null,
      plannedSessionId: null,
      fileSha256: null,
      laps: [],
    };

    const fake = createFakeStore({ activities: [existing], plans: [PLAN] });

    renderPlanPage(fake);

    await waitFor(() => {
      expect(rowTexts()).toHaveLength(2);
    });

    submitManualEntry({ startTime: '2026-01-05T06:30', distanceKm: '5', duration: '30:00' });

    expect(await screen.findByText('Already imported for 2026-01-05 (5.00 km)')).toBeTruthy();
    expect(fake.saved).toHaveLength(0);
  });

  it('accepts a backfilled 2020 entry with no planned session on that date', async () => {
    const fake = createFakeStore({ plans: [PLAN] });

    renderPlanPage(fake);

    await waitFor(() => {
      expect(rowTexts()).toHaveLength(2);
    });

    submitManualEntry({ startTime: '2020-03-01T06:30', distanceKm: '10', duration: '52:00' });

    expect(await screen.findByText('Activity saved.')).toBeTruthy();
    expect(fake.saved).toHaveLength(1);
    expect(fake.saved[0]).toMatchObject({
      startTime: '2020-02-29T23:30:00.000Z',
      localDate: '2020-03-01',
      plannedSessionId: null,
    });
    // The backfilled run matches nothing yet, and that is not an error.
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('surfaces a field error instead of saving an invalid entry', async () => {
    const fake = createFakeStore({ plans: [PLAN] });

    renderPlanPage(fake);

    await waitFor(() => {
      expect(rowTexts()).toHaveLength(2);
    });

    submitManualEntry({ startTime: '2026-01-05T07:06', distanceKm: '8', duration: '40:00' });

    expect(
      await screen.findByText('startTime: Start time cannot be more than 5 minutes in the future'),
    ).toBeTruthy();
    expect(fake.saved).toHaveLength(0);
  });
});

describe('PlanPage — URL state for week and session', () => {
  it('opens the deep-linked session and week, and updates ?session and ?week when toggling', async () => {
    const fake = createFakeStore({ plans: [PLAN] });
    render(
      <MemoryRouter initialEntries={[`/plan?week=1&session=${TODAY_SESSION_ID}`]}>
        <PlanPage appServices={appServicesFor(fake)} services={importServicesFor(fake)} />
        <LocationProbe />
      </MemoryRouter>,
    );

    const row = await screen.findByRole('button', { name: /Intervals/ });
    await waitFor(() => {
      expect(row.getAttribute('aria-expanded')).toBe('true');
      expect(document.querySelector('[data-week="1"][data-focused="true"]')).not.toBeNull();
    });

    fireEvent.click(row);
    await waitFor(() => {
      expect(screen.getByTestId('location').textContent).not.toContain('session=');
    });
    fireEvent.click(row);
    await waitFor(() => {
      const search = screen.getByTestId('location').textContent ?? '';
      expect(search).toContain(`session=${TODAY_SESSION_ID}`);
      expect(search).toContain('week=1');
    });
  });
});

describe('PlanPage — complete and add session entries (Phase B carryover)', () => {
  it('opens the complete sheet from the session detail and the add-session sheet from the week', async () => {
    renderPlanPage(createFakeStore({ plans: [PLAN] }));

    await screen.findByRole('heading', { name: 'Week 1' });

    fireEvent.click(screen.getByRole('button', { name: /Intervals/ }));
    fireEvent.click(screen.getByRole('button', { name: 'Complete' }));
    const dialog = await screen.findByRole('dialog', { name: 'Complete session' });
    expect(dialog).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => {
      expect(screen.queryByRole('dialog', { name: 'Complete session' })).toBeNull();
    });

    fireEvent.click(screen.getByRole('button', { name: 'Add session' }));
    expect(await screen.findByRole('dialog', { name: 'Add session' })).toBeTruthy();
  });
});

describe('PlanPage — offline and privacy', () => {
  it('makes no network call and logs nothing while a manual entry is saved', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );

    const fake = createFakeStore({ plans: [PLAN] });
    renderPlanPage(fake);

    await waitFor(() => {
      expect(rowTexts()).toHaveLength(2);
    });

    submitManualEntry({ startTime: '2026-01-05T06:30', distanceKm: '8', duration: '40:00' });
    expect(await screen.findByText('Activity saved.')).toBeTruthy();

    expect(fetchMock).not.toHaveBeenCalled();
    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
  });
});
