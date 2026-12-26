import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Activity, RunReview } from '@coach/shared';

import { REVIEW_UI_EN, formatReviewUi } from '../reviews/translation';
import { TEST_TODAY, createSeededServices, makeActivity, makePlan, sid } from './fixtures';
import { CompleteSessionSheet } from './CompleteSessionSheet';

const TEXT = REVIEW_UI_EN.completeSession;

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function sessionOf(plan: ReturnType<typeof makePlan>) {
  return (
    plan.weeks.flatMap((week) => week.sessions).find((session) => session.id === sid(111)) ?? null
  );
}

function choose(legend: string, label: string): void {
  const group = screen.getByRole('group', { name: legend });
  fireEvent.click(within(group).getByRole('button', { name: label }));
}

function renderSheet(
  services: ReturnType<typeof createSeededServices>['services'],
  overrides: {
    readonly open?: boolean;
    readonly existingActivity?: Activity | null;
    readonly existingReview?: RunReview | null;
  } = {},
) {
  const plan = makePlan();
  const session = sessionOf(plan);
  const onClose = vi.fn();
  const onSaved = vi.fn();

  render(
    <CompleteSessionSheet
      open={overrides.open ?? true}
      planId={plan.id}
      session={session}
      todayLocalDate={TEST_TODAY}
      services={services}
      existingActivity={overrides.existingActivity ?? null}
      existingReview={overrides.existingReview ?? null}
      onClose={onClose}
      onSaved={onSaved}
    />,
  );

  return { onClose, onSaved, session };
}

describe('CompleteSessionSheet', () => {
  it('prefills the planned date and distance/duration and requires RPE and felt strength', () => {
    const { services } = createSeededServices();
    renderSheet(services);

    expect(screen.getByRole('dialog', { name: TEXT.heading })).toBeTruthy();
    expect((screen.getByLabelText(TEXT.dateLabel) as HTMLInputElement).value).toBe(TEST_TODAY);
    expect((screen.getByLabelText(TEXT.distanceLabel) as HTMLInputElement).value).toBe('6');
    expect((screen.getByLabelText(TEXT.durationLabel) as HTMLInputElement).value).toBe('36:00');

    const save = screen.getByRole('button', { name: TEXT.save }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);

    choose(REVIEW_UI_EN.runReview.rpeLegend, '7');
    expect(save.disabled).toBe(true);

    choose(REVIEW_UI_EN.runReview.feltStrengthLegend, '4');
    expect(save.disabled).toBe(false);
    expect(save.className).toContain('min-h-11');
  });

  it('saves one activity plus one quick review and reports the saved records', async () => {
    const { services, fake } = createSeededServices();
    const { onClose, onSaved } = renderSheet(services);

    choose(REVIEW_UI_EN.runReview.rpeLegend, '7');
    choose(REVIEW_UI_EN.runReview.feltStrengthLegend, '4');
    fireEvent.change(screen.getByLabelText(TEXT.avgHrLabel), { target: { value: '142' } });
    fireEvent.change(screen.getByLabelText(REVIEW_UI_EN.note.label), {
      target: { value: 'Hi\u0000 there\u0007' },
    });
    fireEvent.click(screen.getByRole('button', { name: TEXT.save }));

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalledTimes(1);
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSaved.mock.calls[0]?.[0]).toMatchObject({
      activity: { plannedSessionId: sid(111), distanceM: 6000, movingTimeS: 2160, avgHr: 142 },
      review: { plannedSessionId: sid(111), rpe: 7, feltStrength: 4 },
    });
    expect(fake.writes.filter((entry) => entry.collection === 'activities')).toHaveLength(1);
    expect(fake.writes.filter((entry) => entry.collection === 'runReviews')).toHaveLength(1);

    const storedActivity = fake.rows
      .get('activities')
      ?.find((row) => row['plannedSessionId'] === sid(111));
    const storedReview = fake.rows
      .get('runReviews')
      ?.find((row) => row['plannedSessionId'] === sid(111));
    expect(storedActivity?.['note']).toBe('Hi there');
    expect(storedReview?.['note']).toBe('Hi there');
  });

  it('shows a duplicate conflict message and writes nothing', async () => {
    const existing = makeActivity({
      id: sid(920),
      localDate: TEST_TODAY,
      startTime: '2026-12-06T05:00:00.000Z',
      distanceM: 6000,
      movingTimeS: 2160,
      plannedSessionId: sid(111),
    });
    const { services, fake } = createSeededServices({ activities: [existing] });
    const { onSaved } = renderSheet(services);

    choose(REVIEW_UI_EN.runReview.rpeLegend, '6');
    choose(REVIEW_UI_EN.runReview.feltStrengthLegend, '3');
    fireEvent.click(screen.getByRole('button', { name: TEXT.save }));

    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.getByText(TEXT.errorDuplicate)).toBeTruthy();
    expect(fake.writes).toHaveLength(0);
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('rejects invalid field values with a clear message and writes nothing', async () => {
    const { services, fake } = createSeededServices();
    renderSheet(services);

    choose(REVIEW_UI_EN.runReview.rpeLegend, '6');
    choose(REVIEW_UI_EN.runReview.feltStrengthLegend, '3');
    fireEvent.change(screen.getByLabelText(TEXT.distanceLabel), { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: TEXT.save }));

    expect(await screen.findByText(TEXT.errorInvalid)).toBeTruthy();
    expect(fake.writes).toHaveLength(0);
  });

  it('renders hostile session titles as text, never markup', () => {
    const plan = makePlan();
    const session = sessionOf(plan);
    const hostile = { ...session!, title: '<script>alert(1)</script>' };
    const { services } = createSeededServices();

    const { container } = render(
      <CompleteSessionSheet
        open
        planId={plan.id}
        session={hostile}
        todayLocalDate={TEST_TODAY}
        services={services}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />,
    );

    expect(container.querySelector('script')).toBeNull();
    expect(screen.getByText('<script>alert(1)</script>')).toBeTruthy();
  });

  it('shows a preview of the note hint and makes no network call or console output', async () => {
    const fetchMock = vi.fn(() => {
      throw new Error('network is not allowed');
    });
    vi.stubGlobal('fetch', fetchMock);
    const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );
    const { services } = createSeededServices();
    renderSheet(services);

    expect(
      screen.getByText(
        formatReviewUi(REVIEW_UI_EN.note.hint, { max: '200' }) +
          ' — ' +
          formatReviewUi(REVIEW_UI_EN.note.counter, { count: '0', max: '200' }),
      ),
    ).toBeTruthy();

    choose(REVIEW_UI_EN.runReview.rpeLegend, '5');
    choose(REVIEW_UI_EN.runReview.feltStrengthLegend, '2');
    fireEvent.click(screen.getByRole('button', { name: TEXT.save }));

    await waitFor(() => {
      expect(screen.queryAllByRole('button', { name: TEXT.saving })).toHaveLength(0);
    });
    expect(fetchMock).not.toHaveBeenCalled();
    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
    vi.unstubAllGlobals();
  });
});
