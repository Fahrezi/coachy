import {
  REVIEW_TRANSLATION_EN,
  nextDayFollowUpSchema,
  type NextDayFollowUp,
  type StrengthReview,
} from '@coach/shared';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { ReviewServices } from '../services';
import type { ReviewStore } from '../store';
import { REVIEW_UI_EN } from '../translation';
import { FollowUpCard } from './FollowUpCard';

const NOW = '2026-12-07T05:00:00.000Z';
const TIME_ZONE = 'Asia/Jakarta';

function review(overrides: Partial<StrengthReview> = {}): StrengthReview {
  return {
    id: '01J000000000000000000000R1',
    schemaVersion: 1,
    createdAt: '2026-12-06T05:00:00.000Z',
    updatedAt: '2026-12-06T05:00:00.000Z',
    deletedAt: null,
    plannedSessionId: '01J000000000000000000000S1',
    date: '2026-12-06',
    template: 'A',
    exercises: [],
    strengthFeel: 3,
    rpe: 6,
    challenges: [],
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    reviewedAt: '2026-12-06T05:00:00.000Z',
    lateByHours: 0,
    ...overrides,
  };
}

function services(options: {
  readonly reviews?: readonly StrengthReview[];
  readonly followUps?: readonly NextDayFollowUp[];
  readonly failSave?: boolean;
}): {
  readonly services: ReviewServices;
  readonly saved: NextDayFollowUp[];
  readonly writes: number[];
} {
  const saved: NextDayFollowUp[] = [];
  const writes: number[] = [];
  const reviews = options.reviews ?? [review()];
  const followUps = [...(options.followUps ?? [])];

  const store: ReviewStore = {
    listRunReviews: async () => [],
    saveRunReview: async () => undefined,
    listStrengthReviews: async () => reviews.map((row) => ({ ...row })),
    saveStrengthReview: async () => undefined,
    listFollowUps: async () => followUps.map((row) => ({ ...row })),
    saveFollowUp: async (followUp) => {
      writes.push(1);

      if (options.failSave === true) {
        throw new Error('quota exceeded');
      }

      saved.push(followUp);
      followUps.push(followUp);
    },
    listDrafts: async () => [],
    saveDraft: async () => undefined,
    deleteDraft: async () => undefined,
    listPlans: async () => [],
    listActivities: async () => [],
  };

  return {
    services: { store, now: () => NOW, timeZone: TIME_ZONE },
    saved,
    writes,
  };
}

afterEach(() => {
  cleanup();
});

describe('FollowUpCard — due card, save and dismiss (REQ-F04-3, REQ-F04-4, AC-F04-4)', () => {
  it('renders nothing when no follow-up is due', async () => {
    const { services: seam } = services({ reviews: [] });
    const { container } = render(<FollowUpCard services={seam} />);

    await waitFor(() => {
      expect(container.firstChild).toBeNull();
    });
    expect(screen.queryByText(REVIEW_UI_EN.followUp.question)).toBeNull();
  });

  it('asks the question, labels 0-3 with words, saves the answer and writes one follow-up', async () => {
    const { services: seam, saved } = services({});
    const { container } = render(<FollowUpCard services={seam} />);

    expect(await screen.findByText(REVIEW_UI_EN.followUp.question)).toBeTruthy();
    expect(screen.getByText(REVIEW_UI_EN.followUp.sorenessLegend)).toBeTruthy();

    for (const word of Object.values(REVIEW_TRANSLATION_EN.legSoreness)) {
      expect(screen.getByText(word)).toBeTruthy();
    }

    for (const area of Object.values(REVIEW_TRANSLATION_EN.nextDayAreas)) {
      expect(screen.getByRole('button', { name: area })).toBeTruthy();
    }

    const save = screen.getByRole('button', { name: REVIEW_UI_EN.followUp.save });

    expect((save as HTMLButtonElement).disabled).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: /^3\b/ }));
    fireEvent.click(screen.getByRole('button', { name: REVIEW_TRANSLATION_EN.nextDayAreas.quads }));

    for (const button of screen.getAllByRole('button')) {
      expect(button.className).toContain('min-h-11');
    }

    expect((save as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(save);

    await waitFor(() => {
      expect(saved).toHaveLength(1);
    });

    expect(nextDayFollowUpSchema.safeParse(saved[0]).success).toBe(true);
    expect(saved[0]?.strengthReviewId).toBe('01J000000000000000000000R1');
    expect(saved[0]?.date).toBe('2026-12-07');
    expect(saved[0]?.legSoreness).toBe(3);
    expect(saved[0]?.areas).toEqual(['quads']);

    await waitFor(() => {
      expect(container.firstChild).toBeNull();
    });
  });

  it('dismisses without writing anything', async () => {
    const { services: seam, writes } = services({});
    render(<FollowUpCard services={seam} />);

    await screen.findByText(REVIEW_UI_EN.followUp.question);
    fireEvent.click(screen.getByRole('button', { name: REVIEW_UI_EN.followUp.dismiss }));

    expect(screen.queryByText(REVIEW_UI_EN.followUp.question)).toBeNull();
    expect(writes).toHaveLength(0);
  });

  it('says a store rejection out loud and keeps the card', async () => {
    const { services: seam } = services({ failSave: true });
    render(<FollowUpCard services={seam} />);

    await screen.findByText(REVIEW_UI_EN.followUp.question);
    fireEvent.click(screen.getByRole('button', { name: /^0\b/ }));
    fireEvent.click(screen.getByRole('button', { name: REVIEW_UI_EN.followUp.save }));

    expect((await screen.findByRole('alert')).textContent).toBe(REVIEW_UI_EN.followUp.errorStore);
    expect(screen.getByText(REVIEW_UI_EN.followUp.question)).toBeTruthy();
    expect(screen.queryByText('quota exceeded')).toBeNull();
  });
});
