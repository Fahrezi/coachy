// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  TEST_NOW,
  TEST_TODAY,
  createSeededServices,
  makeActivity,
  makeRunReview,
  sid,
} from '../dashboard/fixtures';
import {
  saveSessionCompletion,
  undoSessionCompletion,
  updateSessionCompletion,
  type CompleteSessionInput,
} from './completeSession';

afterEach(() => {
  vi.restoreAllMocks();
});

const LATER = '2026-12-06T06:00:00.000Z';

function input(overrides: Partial<CompleteSessionInput> = {}): CompleteSessionInput {
  return {
    planId: sid(3),
    plannedSessionId: sid(111),
    weekNo: 5,
    localDate: TEST_TODAY,
    distanceKm: 6,
    durationS: 2160,
    avgHr: 142,
    rpe: 7,
    feltStrength: 4,
    note: 'Felt good',
    ...overrides,
  };
}

function existingCompletion(overrides: { readonly updatedAt?: string } = {}) {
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

describe('updateSessionCompletion', () => {
  it('updates the existing activity and review ids in place without creating duplicates', async () => {
    const { activity, review } = existingCompletion();
    const { services, fake } = createSeededServices({
      activities: [activity],
      runReviews: [review],
      now: () => LATER,
    });

    const result = await updateSessionCompletion(
      services,
      input({
        distanceKm: 7,
        durationS: 2520,
        avgHr: 150,
        rpe: 8,
        feltStrength: 5,
        note: 'updated note',
      }),
    );

    expect(result.activity.id).toBe(sid(930));
    expect(result.activity.createdAt).toBe('2026-12-06T05:00:00.000Z');
    expect(result.activity.updatedAt).toBe(LATER);
    expect(result.activity.distanceM).toBe(7000);
    expect(result.activity.movingTimeS).toBe(2520);
    expect(result.activity.avgHr).toBe(150);
    expect(result.activity.rpe).toBe(8);
    expect(result.activity.note).toBe('updated note');
    expect(result.activity.plannedSessionId).toBe(sid(111));

    expect(result.review.id).toBe(sid(931));
    expect(result.review.createdAt).toBe('2026-12-06T05:00:00.000Z');
    expect(result.review.updatedAt).toBe(LATER);
    expect(result.review.activityId).toBe(sid(930));
    expect(result.review.feltStrength).toBe(5);
    expect(result.review.rpe).toBe(8);
    expect(result.review.note).toBe('updated note');

    expect(fake.rows.get('activities')).toHaveLength(1);
    expect(fake.rows.get('runReviews')).toHaveLength(1);
    expect(fake.writes.filter((entry) => entry.collection === 'activities')).toHaveLength(1);
    expect(fake.writes.filter((entry) => entry.collection === 'runReviews')).toHaveLength(1);
  });

  it('reload sees the updated values from storage', async () => {
    const { activity, review } = existingCompletion();
    const { services } = createSeededServices({
      activities: [activity],
      runReviews: [review],
      now: () => LATER,
    });

    await updateSessionCompletion(
      services,
      input({ distanceKm: 7.5, rpe: 9, feltStrength: 2, note: 'changed' }),
    );

    const activities = await services.adapter.list('activities');
    const reviews = await services.adapter.list('runReviews');
    const storedActivity = activities.find((row) => row.id === sid(930)) as unknown as
      Record<string, unknown> | undefined;
    const storedReview = reviews.find((row) => row.id === sid(931)) as unknown as
      Record<string, unknown> | undefined;

    expect(storedActivity?.['distanceM']).toBe(7500);
    expect(storedActivity?.['updatedAt']).toBe(LATER);
    expect(storedReview?.['rpe']).toBe(9);
    expect(storedReview?.['feltStrength']).toBe(2);
    expect(storedReview?.['note']).toBe('changed');
  });

  it('returns a typed duplicate error when another activity is linked to the session', async () => {
    const { activity, review } = existingCompletion();
    const other = makeActivity({
      id: sid(932),
      localDate: TEST_TODAY,
      startTime: '2026-12-06T05:00:00.000Z',
      distanceM: 6000,
      movingTimeS: 2160,
      plannedSessionId: sid(111),
    });
    const { services, fake } = createSeededServices({
      activities: [activity, other],
      runReviews: [review],
    });

    await expect(updateSessionCompletion(services, input())).rejects.toMatchObject({
      name: 'SessionCompletionError',
      code: 'duplicate',
    });
    expect(fake.writes).toHaveLength(0);
  });

  it('returns not-found when the session has no completion to update', async () => {
    const { services, fake } = createSeededServices({ activities: [] });

    await expect(updateSessionCompletion(services, input())).rejects.toMatchObject({
      code: 'not-found',
    });
    expect(fake.writes).toHaveLength(0);
  });
});

describe('undoSessionCompletion', () => {
  it('tombstones the created activity and its quick run review', async () => {
    const { services, fake } = createSeededServices({ activities: [] });
    const created = await saveSessionCompletion(services, input());

    await undoSessionCompletion(services, created.activity.id);

    const activityRows = fake.rows.get('activities') ?? [];
    const reviewRows = fake.rows.get('runReviews') ?? [];
    const activityRow = activityRows.find((row) => row['id'] === created.activity.id);
    const reviewRow = reviewRows.find((row) => row['id'] === created.review.id);

    expect(activityRow?.['deletedAt']).not.toBeNull();
    expect(reviewRow?.['deletedAt']).not.toBeNull();
    expect(await services.adapter.list('activities')).toHaveLength(0);
    expect(await services.adapter.list('runReviews')).toHaveLength(0);
    expect(TEST_NOW).toBeTruthy();
  });

  it('is idempotent for an unknown activity id', async () => {
    const { services } = createSeededServices({ activities: [] });

    await expect(undoSessionCompletion(services, sid(999))).resolves.toBeUndefined();
  });

  it('maps an adapter delete failure to a typed store error', async () => {
    const activity = makeActivity({
      id: sid(930),
      localDate: TEST_TODAY,
      startTime: '2026-12-06T05:00:00.000Z',
      distanceM: 6000,
      movingTimeS: 2160,
      plannedSessionId: sid(111),
    });
    const { services } = createSeededServices({
      activities: [activity],
      failWrites: new Error('disk full'),
    });

    await expect(undoSessionCompletion(services, sid(930))).rejects.toMatchObject({
      name: 'SessionCompletionError',
      code: 'store',
    });
  });
});
