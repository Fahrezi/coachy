import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ActivityStore } from './activityStore';
import type { ParsedActivity } from './parse/schema';
import { PreviewForm, type PreviewFormProps } from './PreviewForm';
import { ImportServicesProvider, type ImportServices } from './services';
import type { ActivityDraft } from './types';

const NOW = '2026-01-05T00:00:00.000Z';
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

const STORE: ActivityStore = {
  listActivities: () => Promise.resolve([]),
  saveActivity: () => Promise.resolve(),
  listPlans: () => Promise.resolve([]),
};

interface RenderOptions {
  parsed?: ParsedActivity;
  busy?: boolean;
  timeZone?: string;
}

function renderForm(options: RenderOptions = {}): {
  onSubmit: ReturnType<typeof vi.fn<(draft: ActivityDraft) => void>>;
  onCancel: ReturnType<typeof vi.fn<() => void>>;
} {
  const onSubmit = vi.fn<(draft: ActivityDraft) => void>();
  const onCancel = vi.fn<() => void>();
  const services: ImportServices = {
    store: STORE,
    parseFile: () => Promise.reject(new Error('unused')),
    now: () => NOW,
    timeZone: options.timeZone ?? 'Asia/Jakarta',
  };

  const props: PreviewFormProps = {
    parsed: options.parsed ?? PARSED,
    busy: options.busy ?? false,
    onSubmit,
    onCancel,
  };

  render(
    <ImportServicesProvider value={services}>
      <PreviewForm {...props} />
    </ImportServicesProvider>,
  );

  return { onSubmit, onCancel };
}

function submit(): void {
  fireEvent.click(screen.getByRole('button', { name: SAVE_LABEL }));
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('PreviewForm fields', () => {
  it('shows the parsed values in labelled, editable controls and the laps read-only', () => {
    renderForm();

    const labels = [
      'Start time',
      'Distance (km)',
      'Moving time (mm:ss or h:mm:ss)',
      'Average heart rate (bpm)',
      'Max heart rate (bpm)',
      'Cadence (steps per minute)',
      'Elevation gain (m)',
      'RPE (1-10)',
      'Pain flag',
      'Notes',
    ];

    for (const label of labels) {
      expect(screen.getByLabelText(label)).toBeTruthy();
    }

    expect((screen.getByLabelText('Start time') as HTMLInputElement).type).toBe('datetime-local');
    expect((screen.getByLabelText('Start time') as HTMLInputElement).value).toBe(
      '2026-01-05T06:30',
    );
    expect((screen.getByLabelText('Distance (km)') as HTMLInputElement).value).toBe('5.00');
    expect((screen.getByLabelText('RPE (1-10)') as HTMLInputElement).value).toBe('');
    expect(screen.getByText('Laps (read-only)')).toBeTruthy();
    expect(screen.getByText(/1\. 1\.00 km · 6:00 · 150 bpm/)).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy();
  });

  it('interprets the datetime-local value in the injected zone as a UTC instant', () => {
    const { onSubmit } = renderForm();

    submit();

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0]?.[0]).toStrictEqual({
      source: 'gpx',
      startTime: '2026-01-04T23:30:00.000Z',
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
      laps: PARSED.laps,
      fileSha256: null,
      plannedSessionId: null,
    });
  });

  it('renders the instant unchanged in a UTC zone', () => {
    renderForm({ timeZone: 'UTC' });

    expect((screen.getByLabelText('Start time') as HTMLInputElement).value).toBe(
      '2026-01-04T23:30',
    );
  });

  it('reports exactly the edited values', () => {
    const { onSubmit } = renderForm();

    fireEvent.change(screen.getByLabelText('Start time'), {
      target: { value: '2026-01-05T07:00' },
    });
    fireEvent.change(screen.getByLabelText('Distance (km)'), { target: { value: '6.2' } });
    fireEvent.change(screen.getByLabelText('Moving time (mm:ss or h:mm:ss)'), {
      target: { value: '1:02:03' },
    });
    fireEvent.change(screen.getByLabelText('Average heart rate (bpm)'), {
      target: { value: '140' },
    });
    fireEvent.change(screen.getByLabelText('Max heart rate (bpm)'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('RPE (1-10)'), { target: { value: '10' } });
    fireEvent.click(screen.getByLabelText('Pain flag'));
    fireEvent.change(screen.getByLabelText('Notes'), { target: { value: 'steady' } });

    submit();

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit.mock.calls[0]?.[0]).toMatchObject({
      startTime: '2026-01-05T00:00:00.000Z',
      distanceM: 6_200,
      movingTimeS: 3_723,
      avgHr: 140,
      maxHr: null,
      rpe: 10,
      painFlag: true,
      note: 'steady',
    });
  });
});

describe('PreviewForm validation', () => {
  it('blocks save and reports the field for an unparseable distance', () => {
    const { onSubmit } = renderForm();

    fireEvent.change(screen.getByLabelText('Distance (km)'), { target: { value: 'abc' } });
    submit();

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toContain('distanceM');
    expect(screen.getByLabelText('Distance (km)').getAttribute('aria-invalid')).toBe('true');
  });

  it('blocks save for an unparseable moving time', () => {
    const { onSubmit } = renderForm();

    fireEvent.change(screen.getByLabelText('Moving time (mm:ss or h:mm:ss)'), {
      target: { value: '12:99' },
    });
    submit();

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toContain('movingTimeS');
  });

  it('blocks save for an RPE outside 1-10', () => {
    const { onSubmit } = renderForm();

    fireEvent.change(screen.getByLabelText('RPE (1-10)'), { target: { value: '11' } });
    submit();

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toContain('rpe');
  });

  it('blocks save for a note longer than 200 characters', () => {
    const { onSubmit } = renderForm();

    fireEvent.change(screen.getByLabelText('Notes'), { target: { value: 'x'.repeat(201) } });
    submit();

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toContain('note');
  });

  it('blocks save for a local time that does not exist in the zone', () => {
    const { onSubmit } = renderForm({ timeZone: 'America/New_York' });

    // 2026-03-08 02:30 is inside the US spring-forward gap.
    fireEvent.change(screen.getByLabelText('Start time'), {
      target: { value: '2026-03-08T02:30' },
    });
    submit();

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('alert').textContent).toContain('startTime');
  });
});

describe('PreviewForm controls', () => {
  it('calls onCancel and never submits while busy', () => {
    const { onSubmit, onCancel } = renderForm({ busy: true });

    expect((screen.getByRole('button', { name: 'Saving…' }) as HTMLButtonElement).disabled).toBe(
      true,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onCancel).not.toHaveBeenCalled();
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('calls onCancel when the cancel button is active', () => {
    const { onCancel } = renderForm();

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));

    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
