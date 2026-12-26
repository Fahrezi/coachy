import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { Activity, RunReview } from '@coach/shared';

import { REVIEW_UI_EN } from '../reviews/translation';
import {
  TEST_NOW,
  TEST_TODAY,
  createSeededServices,
  makeActivity,
  makePlan,
  makeRunReview,
  sid,
} from './fixtures';
import { CompleteSessionSheet } from './CompleteSessionSheet';

const TEXT = REVIEW_UI_EN.completeSession;
const LATER = '2026-12-06T06:00:00.000Z';

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function sessionOf(plan: ReturnType<typeof makePlan>) {
  return (
    plan.weeks.flatMap((week) => week.sessions).find((session) => session.id === sid(111)) ?? null
  );
}

function existingCompletion(overrides: { readonly updatedAt?: string } = {}): {
  readonly activity: Activity;
  readonly review: RunReview;
} {
  const at = overrides.updatedAt ?? '2026-12-06T05:00:00.000Z';
  const activity = makeActivity({
    id: sid(930),
    createdAt: at,
    updatedAt: at,
    localDate: TEST_TODAY,
    startTime: '2026-12-06T05:00:00.000Z',
    distanceM: 6000,
    movingTimeS: 2160,
    avgHr: 142,
    rpe: 7,
    note: 'old note',
    plannedSessionId: sid(111),
  });
  const review = makeRunReview({
    id: sid(931),
    createdAt: at,
    updatedAt: at,
    plannedSessionId: sid(111),
    activityId: sid(930),
    sessionDate: TEST_TODAY,
    feltStrength: 4,
    rpe: 7,
    note: 'old note',
  });

  return { activity, review };
}

function choose(legend: string, label: string): void {
  const group = screen.getByRole('group', { name: legend });
  fireEvent.click(within(group).getByRole('button', { name: label }));
}

function renderSheet(
  services: ReturnType<typeof createSeededServices>['services'],
  activity: Activity | null,
  review: RunReview | null,
) {
  const plan = makePlan();
  const onClose = vi.fn();
  const onSaved = vi.fn();
  const onUndone = vi.fn();

  render(
    <CompleteSessionSheet
      open
      planId={plan.id}
      session={sessionOf(plan)}
      todayLocalDate={TEST_TODAY}
      services={services}
      existingActivity={activity}
      existingReview={review}
      onClose={onClose}
      onSaved={onSaved}
      onUndone={onUndone}
    />,
  );

  return { onClose, onSaved, onUndone };
}

describe('CompleteSessionSheet — edit, undo and conflict handling (Phase 13 Task 7)', () => {
  it('opens in Update mode prefilled from the stored completion', () => {
    const { activity, review } = existingCompletion();
    const { services } = createSeededServices({ activities: [activity], runReviews: [review] });

    renderSheet(services, activity, review);

    expect(screen.getByRole('dialog', { name: TEXT.editHeading })).toBeTruthy();
    expect((screen.getByLabelText(TEXT.dateLabel) as HTMLInputElement).value).toBe(TEST_TODAY);
    expect((screen.getByLabelText(TEXT.distanceLabel) as HTMLInputElement).value).toBe('6');
    expect((screen.getByLabelText(TEXT.durationLabel) as HTMLInputElement).value).toBe('36:00');
    expect((screen.getByLabelText(TEXT.avgHrLabel) as HTMLInputElement).value).toBe('142');
    expect((screen.getByLabelText(REVIEW_UI_EN.note.label) as HTMLTextAreaElement).value).toBe(
      'old note',
    );
    expect(
      within(screen.getByRole('group', { name: REVIEW_UI_EN.runReview.rpeLegend }))
        .getByRole('button', { name: '7' })
        .getAttribute('aria-pressed'),
    ).toBe('true');
    expect(
      within(screen.getByRole('group', { name: REVIEW_UI_EN.runReview.feltStrengthLegend }))
        .getByRole('button', { name: '4' })
        .getAttribute('aria-pressed'),
    ).toBe('true');
    expect(screen.getByRole('button', { name: TEXT.undo })).toBeTruthy();
  });

  it('updates the same activity and review rows and reports the result', async () => {
    const { activity, review } = existingCompletion();
    const { services, fake } = createSeededServices({
      activities: [activity],
      runReviews: [review],
      now: () => LATER,
    });
    const { onClose, onSaved } = renderSheet(services, activity, review);

    fireEvent.change(screen.getByLabelText(TEXT.distanceLabel), { target: { value: '7' } });
    choose(REVIEW_UI_EN.runReview.rpeLegend, '8');
    choose(REVIEW_UI_EN.runReview.feltStrengthLegend, '5');
    fireEvent.change(screen.getByLabelText(REVIEW_UI_EN.note.label), {
      target: { value: 'updated note' },
    });
    fireEvent.click(screen.getByRole('button', { name: TEXT.save }));

    await waitFor(() => {
      expect(onSaved).toHaveBeenCalledTimes(1);
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSaved.mock.calls[0]?.[0]).toMatchObject({
      activity: { id: sid(930), distanceM: 7000, updatedAt: LATER },
      review: { id: sid(931), rpe: 8, feltStrength: 5, updatedAt: LATER },
    });
    expect(fake.rows.get('activities')).toHaveLength(1);
    expect(fake.rows.get('runReviews')).toHaveLength(1);
  });

  it('shows a duplicate conflict message and writes nothing when another completion claims the session', async () => {
    const { activity, review } = existingCompletion();
    const conflicting = makeActivity({
      id: sid(932),
      localDate: TEST_TODAY,
      startTime: '2026-12-06T05:00:00.000Z',
      distanceM: 6000,
      movingTimeS: 2160,
      plannedSessionId: sid(111),
    });
    const { services, fake } = createSeededServices({
      activities: [activity, conflicting],
      runReviews: [review],
    });
    const { onSaved } = renderSheet(services, activity, review);

    fireEvent.click(screen.getByRole('button', { name: TEXT.save }));

    expect(await screen.findByText(TEXT.errorDuplicate)).toBeTruthy();
    expect(fake.writes).toHaveLength(0);
    expect(onSaved).not.toHaveBeenCalled();
  });

  it('undoes a completion from the sheet: rows are tombstoned and the page is told', async () => {
    const { activity, review } = existingCompletion();
    const { services, fake } = createSeededServices({
      activities: [activity],
      runReviews: [review],
    });
    const { onClose, onSaved, onUndone } = renderSheet(services, activity, review);

    const undo = screen.getByRole('button', { name: TEXT.undo });
    expect(undo.className).toContain('min-h-11');
    fireEvent.click(undo);

    await waitFor(() => {
      expect(onUndone).toHaveBeenCalledTimes(1);
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onSaved).not.toHaveBeenCalled();
    expect(fake.rows.get('activities')?.[0]?.['deletedAt']).not.toBeNull();
    expect(fake.rows.get('runReviews')?.[0]?.['deletedAt']).not.toBeNull();
    expect(TEST_NOW).toBeTruthy();
  });
});
