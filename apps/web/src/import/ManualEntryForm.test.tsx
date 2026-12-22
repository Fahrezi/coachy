import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { ActivityStore } from './activityStore';
import { ManualEntryForm } from './ManualEntryForm';
import { ImportServicesProvider } from './services';
import type { ActivityDraft } from './types';

/** 00:00Z on 2026-01-05 is 07:00 on the same day in Asia/Jakarta (UTC+7). */
const NOW = '2026-01-05T00:00:00.000Z';
const TIME_ZONE = 'Asia/Jakarta';
const FUTURE_ERROR = 'Start time cannot be more than 5 minutes in the future';

const STORE: ActivityStore = {
  listActivities: () => Promise.resolve([]),
  saveActivity: () => Promise.resolve(),
  listPlans: () => Promise.resolve([]),
};

function renderForm(onSubmit: (draft: ActivityDraft) => void = () => undefined): {
  readonly submits: ActivityDraft[];
} {
  const submits: ActivityDraft[] = [];

  render(
    <ImportServicesProvider
      value={{
        store: STORE,
        parseFile: () => Promise.reject(new Error('unused')),
        now: () => NOW,
        timeZone: TIME_ZONE,
      }}
    >
      <ManualEntryForm
        busy={false}
        onSubmit={(draft) => {
          submits.push(draft);
          onSubmit(draft);
        }}
      />
    </ImportServicesProvider>,
  );

  return { submits };
}

function type(label: string, value: string): void {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

function fillValid(): void {
  type('Date and time', '2026-01-05T06:30');
  type('Distance (km)', '5.2');
  type('Duration (mm:ss or h:mm:ss)', '30:00');
}

function submit(): void {
  fireEvent.click(screen.getByRole('button', { name: 'Save run' }));
}

function alertText(): string {
  return screen.getByRole('alert').textContent ?? '';
}

afterEach(() => {
  cleanup();
});

describe('ManualEntryForm — the seven manual fields (REQ-F04-1)', () => {
  it('exposes the labelled date/time, distance, duration, HR, RPE, pain flag and note controls', () => {
    renderForm();

    expect((screen.getByLabelText('Date and time') as HTMLInputElement).type).toBe(
      'datetime-local',
    );
    expect(screen.getByLabelText('Distance (km)')).toBeTruthy();
    expect(screen.getByLabelText('Duration (mm:ss or h:mm:ss)')).toBeTruthy();
    expect(screen.getByLabelText('Average heart rate (bpm)')).toBeTruthy();
    expect(screen.getByLabelText('RPE (1-10)')).toBeTruthy();
    expect((screen.getByLabelText('Pain flag') as HTMLInputElement).type).toBe('checkbox');
    expect(screen.getByLabelText('Notes').tagName).toBe('TEXTAREA');
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.queryAllByRole('link')).toHaveLength(0);
  });

  it('hands over one complete manual draft, with the start time interpreted in the injected zone', () => {
    const { submits } = renderForm();

    fillValid();
    type('Average heart rate (bpm)', '148');
    type('RPE (1-10)', '7');
    fireEvent.click(screen.getByLabelText('Pain flag'));
    type('Notes', 'felt fine');

    submit();

    expect(submits).toHaveLength(1);
    expect(submits[0]).toStrictEqual({
      source: 'manual',
      // 06:30 wall clock in Asia/Jakarta is 23:30Z the previous day; localDate is 2026-01-05.
      startTime: '2026-01-04T23:30:00.000Z',
      distanceM: 5_200,
      movingTimeS: 1_800,
      elapsedTimeS: null,
      avgHr: 148,
      maxHr: null,
      cadence: null,
      elevationGainM: null,
      rpe: 7,
      painFlag: true,
      note: 'felt fine',
      laps: [],
      fileSha256: null,
      plannedSessionId: null,
    });
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('accepts both duration spellings', () => {
    const { submits } = renderForm();

    fillValid();
    type('Duration (mm:ss or h:mm:ss)', '1:02:03');
    submit();

    expect(submits[0]?.movingTimeS).toBe(3_723);

    type('Duration (mm:ss or h:mm:ss)', '45:30');
    submit();

    expect(submits[1]?.movingTimeS).toBe(2_730);
  });

  it('leaves the optional fields null when they are empty', () => {
    const { submits } = renderForm();

    fillValid();
    submit();

    expect(submits[0]).toMatchObject({ avgHr: null, rpe: null, note: null, painFlag: false });
  });
});

describe('ManualEntryForm — invalid input blocks save and names the field (fail closed)', () => {
  it('blocks an empty form and reports the three required fields', () => {
    const { submits } = renderForm();

    submit();

    const text = alertText();

    expect(text).toContain('startTime');
    expect(text).toContain('distanceM');
    expect(text).toContain('movingTimeS');
    expect(submits).toHaveLength(0);
  });

  it('reports a missing distance only', () => {
    const { submits } = renderForm();

    type('Date and time', '2026-01-05T06:30');
    type('Duration (mm:ss or h:mm:ss)', '30:00');
    submit();

    expect(alertText()).toContain('distanceM');
    expect(alertText()).not.toContain('movingTimeS');
    expect(submits).toHaveLength(0);
  });

  it('rejects an RPE of 0 and of 11 with the rpe field error', () => {
    const { submits } = renderForm();

    fillValid();
    type('RPE (1-10)', '0');
    submit();
    expect(alertText()).toContain('rpe');

    type('RPE (1-10)', '11');
    submit();
    expect(alertText()).toContain('rpe');

    expect(submits).toHaveLength(0);
  });

  it('rejects a 201-character note instead of truncating it, and accepts 200', () => {
    const { submits } = renderForm();

    fillValid();
    type('Notes', 'x'.repeat(201));
    submit();

    expect(alertText()).toContain('note');
    expect(submits).toHaveLength(0);

    type('Notes', 'y'.repeat(200));
    submit();

    expect(submits).toHaveLength(1);
    expect(submits[0]?.note).toBe('y'.repeat(200));
  });

  it('rejects a start time more than 5 minutes in the future and accepts 4 minutes', () => {
    const { submits } = renderForm();

    fillValid();
    // 07:06 local is 6 minutes past the injected 07:00 local "now".
    type('Date and time', '2026-01-05T07:06');
    submit();

    expect(alertText()).toContain(FUTURE_ERROR);
    expect(submits).toHaveLength(0);

    type('Date and time', '2026-01-05T07:04');
    submit();

    expect(submits).toHaveLength(1);
    expect(submits[0]?.startTime).toBe('2026-01-05T00:04:00.000Z');
  });

  it('accepts a backfilled 2020 date (no lower bound, REQ-F04-3)', () => {
    const { submits } = renderForm();

    type('Date and time', '2020-03-01T06:30');
    type('Distance (km)', '10');
    type('Duration (mm:ss or h:mm:ss)', '52:00');
    submit();

    expect(submits).toHaveLength(1);
    expect(submits[0]?.startTime).toBe('2020-02-29T23:30:00.000Z');
  });

  it('fails closed on a non-numeric distance and on an unparseable date', () => {
    const { submits } = renderForm();

    type('Date and time', '2026-01-05T06:30');
    type('Distance (km)', 'five');
    type('Duration (mm:ss or h:mm:ss)', '30:00');
    submit();

    expect(alertText()).toContain('distanceM');
    expect(submits).toHaveLength(0);

    fireEvent.change(screen.getByLabelText('Date and time'), { target: { value: '' } });
    type('Distance (km)', '5.2');
    submit();

    expect(alertText()).toContain('startTime');
    expect(submits).toHaveLength(0);
  });

  it('keeps a script payload and control characters as plain note text', () => {
    const { submits } = renderForm();
    const payload = '<script>alert(1)</script>\u0000';

    fillValid();
    type('Notes', payload);

    expect(document.querySelectorAll('script')).toHaveLength(0);
    expect((screen.getByLabelText('Notes') as HTMLTextAreaElement).value).toBe(payload);

    submit();

    // The shared schema strips control characters; the markup stays text.
    expect(submits[0]?.note).toBe('<script>alert(1)</script>');
  });
});

describe('ManualEntryForm — 375 px, labels and busy state', () => {
  it('gives every control a 44 px tap target and a label, with no fixed pixel width', () => {
    const { container } = render(
      <ImportServicesProvider
        value={{
          store: STORE,
          parseFile: () => Promise.reject(new Error('unused')),
          now: () => NOW,
          timeZone: TIME_ZONE,
        }}
      >
        <ManualEntryForm busy={false} onSubmit={() => undefined} />
      </ImportServicesProvider>,
    );

    const controls = [...container.querySelectorAll('input, textarea, button')];
    expect(controls.length).toBeGreaterThan(0);

    for (const control of controls) {
      const className = control.getAttribute('class') ?? '';

      expect(/\bmin-h-11\b|\bh-11\b/.test(className)).toBe(true);
      expect(className).not.toMatch(/\b(?:min-|max-)?w-\[(?:3[2-9]\d|[4-9]\d\d|\d{4,})px\]/);

      if (control.tagName !== 'BUTTON') {
        expect(control.id).not.toBe('');
        expect(container.querySelector(`label[for="${control.id}"]`)).not.toBeNull();
      }
    }
  });

  it('disables every control while a save is in flight', () => {
    render(
      <ImportServicesProvider
        value={{
          store: STORE,
          parseFile: () => Promise.reject(new Error('unused')),
          now: () => NOW,
          timeZone: TIME_ZONE,
        }}
      >
        <ManualEntryForm busy onSubmit={() => undefined} />
      </ImportServicesProvider>,
    );

    expect((screen.getByRole('button', { name: 'Saving…' }) as HTMLButtonElement).disabled).toBe(
      true,
    );
    expect((screen.getByLabelText('Distance (km)') as HTMLInputElement).disabled).toBe(true);
  });
});
