import { beforeEach, describe, expect, it, vi } from 'vitest';

import { weeklyReviewSchema, type WeeklyReview } from '@coach/shared';

import type { AppServices } from '../app/services';
import { createFakeAdapter, sid, type FakeAdapter } from '../dashboard/fixtures';
import { isoWeekNumber, saveWeeklyReview, weeklyReviewDue } from './weeklyReview';

const NOW = '2026-12-06T05:00:00.000Z';
const TIME_ZONE = 'Asia/Jakarta';

function makeServices(fake: FakeAdapter): AppServices {
  return { adapter: fake.adapter, now: () => NOW, timeZone: TIME_ZONE };
}

function existingReview(overrides: Partial<WeeklyReview> = {}): WeeklyReview {
  return weeklyReviewSchema.parse({
    id: sid(101),
    schemaVersion: 1,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    weekNo: isoWeekNumber('2026-12-06'),
    energy: 3,
    motivation: 4,
    ...overrides,
  });
}

beforeEach(() => {
  vi.stubGlobal('crypto', {
    getRandomValues: (array: Uint8Array): Uint8Array => {
      array.fill(9);
      return array;
    },
  });
});

describe('weeklyReviewDue (REQ-F04-8)', () => {
  it('is due only on a Sunday without a live review for that ISO week', () => {
    expect(isoWeekNumber('2026-12-06')).toBe(49);
    expect(weeklyReviewDue('2026-12-06', [])).toBe(true);
    expect(weeklyReviewDue('2026-12-05', [])).toBe(false);
    expect(weeklyReviewDue('2026-12-07', [])).toBe(false);
    expect(weeklyReviewDue('not-a-date', [])).toBe(false);
    expect(weeklyReviewDue('2026-12-06', [existingReview()])).toBe(false);
    expect(weeklyReviewDue('2026-12-06', [existingReview({ deletedAt: NOW })])).toBe(true);
  });
});

describe('saveWeeklyReview (REQ-F04-8)', () => {
  it('writes one validated WeeklyReview to weeklyReviews', async () => {
    const fake = createFakeAdapter();
    const services = makeServices(fake);

    const saved = await saveWeeklyReview(services, {
      weekNo: 49,
      energy: 4,
      motivation: 5,
      sleepAvg: 3,
      topChallenge: 'legs_heavy',
      note: 'Good week',
    });

    expect(weeklyReviewSchema.safeParse(saved).success).toBe(true);
    expect(saved).toMatchObject({
      schemaVersion: 1,
      weekNo: 49,
      energy: 4,
      motivation: 5,
      sleepAvg: 3,
      topChallenge: 'legs_heavy',
      note: 'Good week',
      deletedAt: null,
    });
    expect(fake.writes).toStrictEqual([{ collection: 'weeklyReviews', id: saved.id }]);
  });

  it('omits every optional field that was not answered', async () => {
    const fake = createFakeAdapter();
    const saved = await saveWeeklyReview(makeServices(fake), {
      weekNo: 49,
      energy: 2,
      motivation: 3,
    });

    expect(saved.sleepAvg).toBeUndefined();
    expect(saved.stress).toBeUndefined();
    expect(saved.topChallenge).toBeUndefined();
    expect(saved.note).toBeUndefined();
  });

  it('rejects out-of-range values before writing anything', async () => {
    const fake = createFakeAdapter();

    await expect(
      saveWeeklyReview(makeServices(fake), { weekNo: 49, energy: 6, motivation: 3 }),
    ).rejects.toThrow();
    await expect(
      saveWeeklyReview(makeServices(fake), { weekNo: 0, energy: 3, motivation: 3 }),
    ).rejects.toThrow();
    expect(fake.writes).toHaveLength(0);
  });
});
