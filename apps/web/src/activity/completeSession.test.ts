// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  TEST_NOW,
  TEST_TODAY,
  createSeededServices,
  makeActivity,
  sid,
} from '../dashboard/fixtures';
import {
  SessionCompletionError,
  saveSessionCompletion,
  type CompleteSessionInput,
} from './completeSession';

afterEach(() => {
  vi.restoreAllMocks();
});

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

describe('saveSessionCompletion', () => {
  it('writes one activity linked to the planned session and one quick run review', async () => {
    const { services, fake } = createSeededServices();
    const before = fake.writes.length;

    const result = await saveSessionCompletion(services, input());

    expect(result.activity.plannedSessionId).toBe(sid(111));
    expect(result.activity.source).toBe('manual');
    expect(result.activity.localDate).toBe(TEST_TODAY);
    expect(result.activity.startTime).toBe('2026-12-06T05:00:00.000Z');
    expect(result.activity.distanceM).toBe(6000);
    expect(result.activity.movingTimeS).toBe(2160);
    expect(result.activity.avgHr).toBe(142);
    expect(result.activity.rpe).toBe(7);
    expect(result.activity.note).toBe('Felt good');
    expect(result.activity.painFlag).toBe(false);
    expect(result.activity.fileSha256).toBeNull();
    expect(result.activity.laps).toStrictEqual([]);

    expect(result.review.plannedSessionId).toBe(sid(111));
    expect(result.review.activityId).toBe(result.activity.id);
    expect(result.review.sessionDate).toBe(TEST_TODAY);
    expect(result.review.reviewedAt).toBe(TEST_NOW);
    expect(result.review.feltStrength).toBe(4);
    expect(result.review.rpe).toBe(7);
    expect(result.review.painLabel).toBe('none');
    expect(result.review.painLevel).toBe('none');
    expect(result.review.pain).toStrictEqual([]);
    expect(result.review.challenges).toStrictEqual([]);
    expect(result.review.note).toBe('Felt good');

    const newWrites = fake.writes.slice(before);
    expect(newWrites.filter((entry) => entry.collection === 'activities')).toHaveLength(1);
    expect(newWrites.filter((entry) => entry.collection === 'runReviews')).toHaveLength(1);
  });

  it('keeps the stored ids deterministic for the same session and clock', async () => {
    const first = createSeededServices();
    const second = createSeededServices();

    const left = await saveSessionCompletion(first.services, input());
    const right = await saveSessionCompletion(second.services, input());

    expect(left.activity.id).toBe(right.activity.id);
    expect(left.review.id).toBe(right.review.id);
  });

  it('strips control characters from the note and caps it at 200 characters', async () => {
    const { services, fake } = createSeededServices();
    const longNote = `Hi\u0000 there\u0007 ${'x'.repeat(250)}`;

    const result = await saveSessionCompletion(services, input({ note: longNote }));

    expect(result.activity.note).toBe(`Hi there ${'x'.repeat(200 - 'Hi there '.length)}`);
    expect(result.activity.note?.length).toBe(200);
    expect(result.review.note).toBe(result.activity.note);
    expect(fake.writes.some((entry) => entry.collection === 'activities')).toBe(true);
  });

  it('renders free text as data: HTML in a note is stored as literal text, never markup', async () => {
    const { services } = createSeededServices();
    const payload = '<script>alert(1)</script>';

    const result = await saveSessionCompletion(services, input({ note: payload }));

    expect(result.activity.note).toBe(payload);
    expect(result.review.note).toBe(payload);
  });

  it.each([
    ['rpe out of range', { rpe: 11 }],
    ['felt strength out of range', { feltStrength: 0 }],
    ['invalid local date', { localDate: '2026-02-30' }],
    ['zero distance', { distanceKm: 0 }],
    ['negative duration', { durationS: -1 }],
    ['heart rate out of range', { avgHr: 10 }],
  ])('rejects %s with a typed invalid error and writes nothing', async (_label, patch) => {
    const { services, fake } = createSeededServices();

    await expect(saveSessionCompletion(services, input(patch))).rejects.toMatchObject({
      name: 'SessionCompletionError',
      code: 'invalid',
    });
    expect(fake.writes).toHaveLength(0);
  });

  it('refuses a duplicate completion of the same session and writes nothing', async () => {
    const existing = makeActivity({
      id: sid(910),
      localDate: TEST_TODAY,
      startTime: '2026-12-06T05:00:00.000Z',
      distanceM: 6000,
      movingTimeS: 2160,
      plannedSessionId: sid(111),
    });
    const { services, fake } = createSeededServices({ activities: [existing] });

    await expect(saveSessionCompletion(services, input())).rejects.toMatchObject({
      name: 'SessionCompletionError',
      code: 'duplicate',
    });
    expect(fake.writes).toHaveLength(0);
  });

  it('refuses a similar unlinked activity on the same day and writes nothing', async () => {
    const similar = makeActivity({
      id: sid(911),
      localDate: TEST_TODAY,
      startTime: '2026-12-06T05:02:00.000Z',
      distanceM: 6100,
      movingTimeS: 2160,
      plannedSessionId: null,
    });
    const { services, fake } = createSeededServices({ activities: [similar] });

    await expect(saveSessionCompletion(services, input())).rejects.toMatchObject({
      code: 'duplicate',
    });
    expect(fake.writes).toHaveLength(0);
  });

  it('returns a typed not-found error when the plan or session does not exist', async () => {
    const { services, fake } = createSeededServices();

    await expect(
      saveSessionCompletion(services, input({ plannedSessionId: sid(999) })),
    ).rejects.toMatchObject({ name: 'SessionCompletionError', code: 'not-found' });
    await expect(
      saveSessionCompletion(services, input({ planId: sid(999) })),
    ).rejects.toMatchObject({ code: 'not-found' });
    expect(fake.writes).toHaveLength(0);
  });

  it('maps an adapter failure to a typed store error', async () => {
    const { services } = createSeededServices({ failWrites: new Error('disk full') });

    await expect(saveSessionCompletion(services, input())).rejects.toBeInstanceOf(
      SessionCompletionError,
    );
    await expect(saveSessionCompletion(services, input())).rejects.toMatchObject({
      code: 'store',
    });
  });

  it('makes no network call and logs nothing', async () => {
    const fetchMock = vi.fn(() => {
      throw new Error('network is not allowed');
    });
    vi.stubGlobal('fetch', fetchMock);
    const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method),
    );
    const { services } = createSeededServices();

    await saveSessionCompletion(services, input());

    expect(fetchMock).not.toHaveBeenCalled();
    for (const spy of consoleSpies) {
      expect(spy).not.toHaveBeenCalled();
    }
    vi.unstubAllGlobals();
  });
});
