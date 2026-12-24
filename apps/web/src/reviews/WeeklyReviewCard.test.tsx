import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { weeklyReviewSchema } from '@coach/shared';

import type { AppServices } from '../app/services';
import { createFakeAdapter, sid, type FakeAdapter } from '../dashboard/fixtures';
import { WeeklyReviewCard } from './WeeklyReviewCard';
import { isoWeekNumber } from './weeklyReview';

const SUNDAY_NOW = '2026-12-06T05:00:00.000Z';
const MONDAY_NOW = '2026-12-07T05:00:00.000Z';
const TIME_ZONE = 'Asia/Jakarta';
const TEXT = {
  heading: 'Weekly review',
  energy: 'Energy this week (1-5)',
  motivation: 'Motivation this week (1-5)',
  sleep: 'Sleep this week (optional, 1-5)',
  stress: 'Stress this week (optional, 1-5)',
  save: 'Save weekly review',
  dismiss: 'Dismiss',
  required: 'Pick energy and motivation before saving.',
  saved: 'Weekly review saved on this device.',
  challenge: 'Top challenge this week (optional)',
  note: 'Note (optional)',
};

function servicesFor(fake: FakeAdapter, now = SUNDAY_NOW): AppServices {
  return { adapter: fake.adapter, now: () => now, timeZone: TIME_ZONE };
}

beforeEach(() => {
  vi.stubGlobal('crypto', {
    getRandomValues: (array: Uint8Array): Uint8Array => {
      array.fill(5);
      return array;
    },
  });
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe('WeeklyReviewCard (REQ-F04-8)', () => {
  it('appears on a Sunday when no review exists for that ISO week', async () => {
    const fake = createFakeAdapter();
    render(<WeeklyReviewCard services={servicesFor(fake)} />);

    expect(await screen.findByText(TEXT.heading)).toBeTruthy();
  });

  it('is absent on a non-Sunday and when a review exists for that ISO week', async () => {
    const monday = createFakeAdapter();
    const { container, unmount } = render(
      <WeeklyReviewCard services={servicesFor(monday, MONDAY_NOW)} />,
    );

    await waitFor(() => {
      expect(container.textContent).toBe('');
    });
    expect(screen.queryByText(TEXT.heading)).toBeNull();
    unmount();

    const fake = createFakeAdapter();
    fake.seed('weeklyReviews', {
      id: sid(102),
      schemaVersion: 1,
      createdAt: SUNDAY_NOW,
      updatedAt: SUNDAY_NOW,
      deletedAt: null,
      weekNo: isoWeekNumber('2026-12-06'),
      energy: 3,
      motivation: 3,
    });
    const second = render(<WeeklyReviewCard services={servicesFor(fake)} />);

    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(second.container.textContent).toBe('');
  });

  it('requires energy and motivation, then saves a valid WeeklyReview record', async () => {
    const fake = createFakeAdapter();
    render(<WeeklyReviewCard services={servicesFor(fake)} />);

    await screen.findByText(TEXT.heading);
    fireEvent.click(screen.getByRole('button', { name: TEXT.save }));
    expect(await screen.findByText(TEXT.required)).toBeTruthy();
    expect(fake.writes).toHaveLength(0);

    const groups = screen.getAllByRole('group');
    const energy = groups.find((group) => group.textContent?.includes(TEXT.energy)) as HTMLElement;
    const motivation = groups.find((group) =>
      group.textContent?.includes(TEXT.motivation),
    ) as HTMLElement;
    fireEvent.click(within(energy).getByRole('button', { name: '4' }));
    fireEvent.click(within(motivation).getByRole('button', { name: '5' }));

    fireEvent.change(screen.getByLabelText(TEXT.challenge), { target: { value: 'legs_heavy' } });
    fireEvent.change(screen.getByLabelText(TEXT.note), { target: { value: 'A good week' } });

    fireEvent.click(screen.getByRole('button', { name: TEXT.save }));

    expect(await screen.findByText(TEXT.saved)).toBeTruthy();
    expect(fake.writes).toHaveLength(1);
    expect(fake.writes[0]?.collection).toBe('weeklyReviews');

    const stored = (fake.rows.get('weeklyReviews') ?? [])[0];
    expect(weeklyReviewSchema.safeParse(stored).success).toBe(true);
    expect(stored).toMatchObject({
      weekNo: 49,
      energy: 4,
      motivation: 5,
      topChallenge: 'legs_heavy',
      note: 'A good week',
    });
    expect(stored?.['sleepAvg']).toBeUndefined();
    expect(stored?.['stress']).toBeUndefined();
  });

  it('dismiss writes nothing and hides the card for the week', async () => {
    const fake = createFakeAdapter();
    const { container } = render(<WeeklyReviewCard services={servicesFor(fake)} />);

    await screen.findByText(TEXT.heading);
    fireEvent.click(screen.getByRole('button', { name: TEXT.dismiss }));

    expect(container.textContent).toBe('');
    expect(fake.writes).toHaveLength(0);
  });
});
