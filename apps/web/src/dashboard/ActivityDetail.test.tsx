import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { activitySchema } from '@coach/shared';

import type { AppServices } from '../app/services';
import { createFakeAdapter, sid, type FakeAdapter } from './fixtures';
import { formatFriendlyDate } from '../ui/formatters';
import { ActivityDetail } from './ActivityDetail';

const NOW = '2026-12-06T05:00:00.000Z';
const TIME_ZONE = 'Asia/Jakarta';
const ACTIVITY_ID = sid(11);
const SESSION_ID = sid(12);

function makeServices(fake: FakeAdapter, overrides: Partial<AppServices> = {}): AppServices {
  return { adapter: fake.adapter, now: () => NOW, timeZone: TIME_ZONE, ...overrides };
}

function activityRecord(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    id: ACTIVITY_ID,
    schemaVersion: 1,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    source: 'fit',
    startTime: '2026-12-05T23:00:00.000Z',
    localDate: '2026-12-05',
    distanceM: 10_000,
    movingTimeS: 3_000,
    avgHr: 145,
    maxHr: 170,
    cadence: 180,
    elevationGainM: 120,
    rpe: 6,
    painFlag: true,
    note: 'Steady run',
    plannedSessionId: SESSION_ID,
    fileSha256: null,
    laps: [
      { index: 1, distanceM: 5_000, durationS: 1_500, avgHr: 140 },
      { index: 2, distanceM: 5_000, durationS: 1_500, avgHr: 150 },
    ],
    ...overrides,
  };
}

beforeEach(() => {
  vi.stubGlobal('crypto', {
    getRandomValues: (array: Uint8Array): Uint8Array => {
      array.fill(3);
      return array;
    },
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('ActivityDetail — summary, laps and charts (REQ-F04-3)', () => {
  it('renders the summary, laps table, pace/HR charts and note as text', async () => {
    const fake = createFakeAdapter();
    fake.seed('activities', activityRecord());

    render(<ActivityDetail activityId={ACTIVITY_ID} services={makeServices(fake)} />);

    expect(await screen.findByText('Summary')).toBeTruthy();
    expect(document.body.textContent).toContain(formatFriendlyDate('2026-12-05'));
    expect(document.body.textContent).toContain('10 km');
    expect(document.body.textContent).toContain('50:00');
    expect(document.body.textContent).toContain('145 bpm');
    expect(document.body.textContent).toContain('170 bpm');
    expect(document.body.textContent).toContain('180 steps/min');
    expect(document.body.textContent).toContain('120 m');
    expect(document.body.textContent).toContain('fit');
    expect(screen.getByText('RPE: 6')).toBeTruthy();
    expect(screen.getByText('Pain flag: Yes')).toBeTruthy();
    expect(screen.getAllByText('Steady run').length).toBeGreaterThan(0);

    const table = screen.getByRole('table');
    expect(table.querySelectorAll('tbody tr')).toHaveLength(2);
    expect(table.textContent).toContain('140 bpm');
    expect(table.textContent).toContain('5:00 /km');

    expect(screen.getByRole('img', { name: 'Pace per lap chart' })).toBeTruthy();
    expect(screen.getByRole('img', { name: 'Average heart rate per lap chart' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Open session review' }).getAttribute('href')).toBe(
      `/reviews?review=${SESSION_ID}`,
    );
  });

  it('renders the zero-lap state and the not-linked review line', async () => {
    const fake = createFakeAdapter();
    fake.seed('activities', activityRecord({ laps: [], plannedSessionId: null }));

    render(<ActivityDetail activityId={ACTIVITY_ID} services={makeServices(fake)} />);

    expect(
      await screen.findByText(
        'No laps recorded for this activity. Laps appear here once a file includes them.',
      ),
    ).toBeTruthy();
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getAllByText(/No laps yet/)).toHaveLength(2);
    expect(screen.getByText('This activity is not linked to a planned session.')).toBeTruthy();
  });

  it('shows an honest not-found line for an unknown id', async () => {
    const fake = createFakeAdapter();

    render(<ActivityDetail activityId="unknown" services={makeServices(fake)} />);

    expect(await screen.findByText('That activity was not found on this device.')).toBeTruthy();
  });

  it('shows an error line with Retry for a malformed stored record', async () => {
    const fake = createFakeAdapter();
    fake.seed('activities', {
      id: ACTIVITY_ID,
      schemaVersion: 1,
      deletedAt: null,
      distanceM: 'nope',
    });

    render(<ActivityDetail activityId={ACTIVITY_ID} services={makeServices(fake)} />);

    expect(await screen.findByText('This activity record could not be read.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
  });

  it('shows an error line with Retry when the adapter read fails', async () => {
    const fake = createFakeAdapter({ failReads: new Error('storage down') });

    render(<ActivityDetail activityId={ACTIVITY_ID} services={makeServices(fake)} />);

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeTruthy();
  });
});

describe('ActivityDetail — note editor (REQ-F04-3)', () => {
  it('saves the note through the adapter, stripped, bounded and with updatedAt bumped', async () => {
    const fake = createFakeAdapter();
    fake.seed('activities', activityRecord());
    const later = '2026-12-07T06:00:00.000Z';

    render(
      <ActivityDetail
        activityId={ACTIVITY_ID}
        services={makeServices(fake, { now: () => later })}
      />,
    );

    const editor = await screen.findByLabelText('Activity note');
    const longText = `Run\u0000 well ${'a'.repeat(260)}`;
    fireEvent.change(editor, { target: { value: longText } });
    fireEvent.click(screen.getByRole('button', { name: 'Save note' }));

    expect(await screen.findByText('Note saved on this device.')).toBeTruthy();
    expect(fake.writes).toStrictEqual([{ collection: 'activities', id: ACTIVITY_ID }]);

    const stored = (fake.rows.get('activities') ?? [])[0];
    expect(activitySchema.safeParse(stored).success).toBe(true);
    expect(stored?.['updatedAt']).toBe(later);
    expect(String(stored?.['note'])).not.toContain('\u0000');
    expect(String(stored?.['note'])).toHaveLength(200);
  });
});
