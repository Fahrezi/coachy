import {
  FELT_STRENGTH_IDS,
  REVIEW_TRANSLATION_EN,
  describeRpe,
  type PlannedSession,
  type RunReview,
} from '@coach/shared';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import type { ReviewDraft } from '../draft';
import type { ReviewServices } from '../services';
import type { ReviewStore } from '../store';
import { REVIEW_UI_EN, formatReviewUi } from '../translation';
import { RunReviewScreen } from './RunReviewScreen';

/**
 * The 7B run review screen (REQ-F02-1 … REQ-F02-9, AC-F02-1 … AC-F02-11).
 *
 * Every case drives the real component with a fake store and a fixed clock: nothing here touches
 * IndexedDB, the network or the wall clock, and no real health data is used.
 */

const NOW = '2026-12-06T05:00:00.000Z';
const LATER = '2026-12-07T09:30:00.000Z';
const TIME_ZONE = 'Asia/Jakarta';
const SESSION_ID = '01J000000000000000000000A1';

const SESSION: PlannedSession = {
  id: SESSION_ID,
  weekNo: 1,
  day: 'sun',
  date: '2026-12-06',
  slot: 'quality',
  kind: 'interval',
  title: 'Intervals',
  plannedDistanceM: 8_000,
  targets: [],
  strengthTemplate: null,
  templateSessionId: null,
};

interface FakeStore {
  readonly store: ReviewStore;
  readonly reviews: RunReview[];
  readonly drafts: ReviewDraft[];
  readonly saved: RunReview[];
  readonly deletedDrafts: string[];
}

function fakeStore(
  seed: { reviews?: RunReview[]; drafts?: ReviewDraft[]; fail?: 'save' | 'load' } = {},
): FakeStore {
  const reviews = [...(seed.reviews ?? [])];
  const drafts = [...(seed.drafts ?? [])];
  const saved: RunReview[] = [];
  const deletedDrafts: string[] = [];
  const fail = seed.fail;

  const store: ReviewStore = {
    listRunReviews: async () => {
      if (fail === 'load') {
        throw new Error('storage offline');
      }

      return reviews.map((review) => ({ ...review }));
    },
    saveRunReview: async (review) => {
      if (fail === 'save') {
        throw new Error('quota exceeded');
      }

      saved.push(review);
      reviews.push(review);
    },
    listStrengthReviews: async () => [],
    saveStrengthReview: async () => undefined,
    listFollowUps: async () => [],
    saveFollowUp: async () => undefined,
    listDrafts: async () => drafts.map((draft) => ({ ...draft })),
    saveDraft: async (draft) => {
      const index = drafts.findIndex((row) => row.targetKey === draft.targetKey);

      if (index >= 0) {
        drafts[index] = draft;
      } else {
        drafts.push(draft);
      }
    },
    deleteDraft: async (id) => {
      deletedDrafts.push(id);
      const index = drafts.findIndex((row) => row.id === id);

      if (index >= 0) {
        drafts.splice(index, 1);
      }
    },
    listPlans: async () => [],
    listActivities: async () => [],
  };

  return { store, reviews, drafts, saved, deletedDrafts };
}

function services(store: ReviewStore, now = NOW): ReviewServices {
  return { store, now: () => now, timeZone: TIME_ZONE };
}

/** The accessible name of a felt-strength button: its shared label (REQ-F02-1). */
function feltName(value: number): RegExp {
  const id = FELT_STRENGTH_IDS[value - 1];

  return new RegExp(`^${REVIEW_TRANSLATION_EN.feltStrength[id]}$`);
}

/** The accessible name of an RPE button: the number and its descriptor. */
function rpeName(value: number): RegExp {
  const descriptor = describeRpe(value);

  return descriptor === null
    ? new RegExp(`^${value}$`)
    : new RegExp(`^${value}\\s*${REVIEW_TRANSLATION_EN.rpeDescriptors[descriptor]}$`);
}

const felt = (value: number): HTMLElement => screen.getByRole('button', { name: feltName(value) });
const rpe = (value: number): HTMLElement => screen.getByRole('button', { name: rpeName(value) });
const saveButton = (): HTMLElement =>
  screen.getByRole('button', { name: REVIEW_UI_EN.runReview.save });
const detailsButton = (): HTMLElement =>
  screen.getByRole('button', { name: REVIEW_UI_EN.runReview.addDetails });

function openDetails(): void {
  fireEvent.click(detailsButton());
}

async function ready(fake: FakeStore, now = NOW): Promise<void> {
  render(<RunReviewScreen session={SESSION} services={services(fake.store, now)} />);

  await screen.findByRole('button', { name: REVIEW_UI_EN.runReview.save });
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('quick layer (AC-F02-1, AC-F02-2)', () => {
  it('AC-F02-1: the quick path is 4 taps — card link, one rating, one RPE, one Save (<= 6)', async () => {
    const fake = fakeStore();
    const taps: string[] = [];

    await ready(fake);

    // Tap 1 is the Home card link that opened this screen (REQ-F02-1 counts it).
    taps.push('card-link');
    fireEvent.click(felt(4));
    taps.push('felt-strength');
    fireEvent.click(rpe(5));
    taps.push('rpe');
    fireEvent.click(saveButton());
    taps.push('save');

    await waitFor(() => {
      expect(fake.saved).toHaveLength(1);
    });

    expect(taps).toHaveLength(4);
    expect(taps.length).toBeLessThanOrEqual(6);
  });

  it('AC-F02-2: both ratings start empty and Save is disabled until both are set', async () => {
    const fake = fakeStore();

    await ready(fake);

    // Nothing is preselected: no felt-strength or RPE button is pressed.
    for (const value of [1, 2, 3, 4, 5]) {
      expect(felt(value).getAttribute('aria-pressed')).toBe('false');
    }

    for (const value of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]) {
      expect(rpe(value).getAttribute('aria-pressed')).toBe('false');
    }

    expect(saveButton()).toHaveProperty('disabled', true);

    fireEvent.click(felt(3));
    expect(saveButton()).toHaveProperty('disabled', true);

    fireEvent.click(rpe(6));
    expect(saveButton()).toHaveProperty('disabled', false);

    fireEvent.click(saveButton());

    await waitFor(() => {
      expect(fake.saved).toHaveLength(1);
    });

    expect(fake.saved[0]?.feltStrength).toBe(3);
    expect(fake.saved[0]?.rpe).toBe(6);
    expect(fake.saved[0]?.plannedSessionId).toBe(SESSION_ID);
    expect(fake.saved[0]?.reviewedAt).toBe(NOW);
  });

  it('shows a translated confirmation and writes the record once', async () => {
    const fake = fakeStore();

    await ready(fake);
    fireEvent.click(felt(2));
    fireEvent.click(rpe(2));
    fireEvent.click(saveButton());

    expect(await screen.findByText(REVIEW_UI_EN.runReview.saved)).toBeTruthy();
    expect(fake.saved).toHaveLength(1);
    expect(fake.saved[0]?.rpe).toBe(2);
  });
});

describe('pain block blocks Save (AC-F02-3, AC-F02-4)', () => {
  it('refuses a Pain label without details and writes nothing, then accepts a full entry', async () => {
    const fake = fakeStore();

    await ready(fake);
    fireEvent.click(felt(4));
    fireEvent.click(rpe(5));
    openDetails();
    fireEvent.click(screen.getByRole('button', { name: REVIEW_TRANSLATION_EN.painLabels.pain }));

    expect(saveButton()).toHaveProperty('disabled', true);

    fireEvent.change(screen.getByLabelText(REVIEW_UI_EN.painBlock.area), {
      target: { value: 'calf' },
    });
    expect(saveButton()).toHaveProperty('disabled', true);

    fireEvent.click(screen.getByRole('button', { name: REVIEW_TRANSLATION_EN.painSides.left }));
    fireEvent.change(screen.getByLabelText(REVIEW_UI_EN.painBlock.severity), {
      target: { value: '3' },
    });
    expect(saveButton()).toHaveProperty('disabled', true);

    fireEvent.change(screen.getByLabelText(REVIEW_UI_EN.painBlock.effect), {
      target: { value: 'none' },
    });
    expect(saveButton()).toHaveProperty('disabled', false);
    expect(fake.saved).toHaveLength(0);

    fireEvent.click(saveButton());

    await waitFor(() => {
      expect(fake.saved).toHaveLength(1);
    });

    // The label is the user's pick; the level is derived from the entry, never typed.
    expect(fake.saved[0]?.painLabel).toBe('pain');
    expect(fake.saved[0]?.painLevel).toBe('niggle');
    expect(fake.saved[0]?.pain).toStrictEqual([
      { area: 'calf', side: 'left', severity: 3, effect: 'none' },
    ]);
  });
});

describe('challenges and note (AC-F02-5, AC-F02-6)', () => {
  it('AC-F02-5: stores four challenges and announces the refusal of a fifth', async () => {
    const fake = fakeStore();

    await ready(fake);
    fireEvent.click(felt(3));
    fireEvent.click(rpe(4));
    openDetails();

    for (const challenge of ['legs_heavy', 'breathing', 'stomach', 'mental'] as const) {
      fireEvent.click(
        screen.getByRole('button', { name: REVIEW_TRANSLATION_EN.challenges[challenge].label }),
      );
    }

    const fifth = screen.getByRole('button', {
      name: REVIEW_TRANSLATION_EN.challenges.hydration.label,
    });

    expect(fifth.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(fifth);
    expect(screen.getByRole('status').textContent).toBe('You can pick up to 4');

    fireEvent.click(saveButton());

    await waitFor(() => {
      expect(fake.saved).toHaveLength(1);
    });

    expect(fake.saved[0]?.challenges).toStrictEqual([
      'legs_heavy',
      'breathing',
      'stomach',
      'mental',
    ]);
  });

  it('AC-F02-6: a note with a script tag is stored verbatim and rendered as text', async () => {
    const fake = fakeStore();
    const payload = '<script>alert(1)</script>';

    await ready(fake);
    fireEvent.click(felt(3));
    fireEvent.click(rpe(4));
    openDetails();

    const note = screen.getByLabelText(REVIEW_UI_EN.note.label);
    fireEvent.change(note, { target: { value: payload } });

    expect(document.body.querySelector('script')).toBeNull();
    expect(screen.getByLabelText(REVIEW_UI_EN.note.label)).toHaveProperty('value', payload);

    fireEvent.click(saveButton());

    await waitFor(() => {
      expect(fake.saved).toHaveLength(1);
    });

    expect(fake.saved[0]?.note).toBe(payload);
  });

  it('AC-F02-6: a 201-character note disables Save and writes nothing', async () => {
    const fake = fakeStore();

    await ready(fake);
    fireEvent.click(felt(3));
    fireEvent.click(rpe(4));
    openDetails();
    fireEvent.change(screen.getByLabelText(REVIEW_UI_EN.note.label), {
      target: { value: 'a'.repeat(201) },
    });

    expect(saveButton()).toHaveProperty('disabled', true);
    expect(fake.saved).toHaveLength(0);
  });
});

describe('drafts and edit (AC-F02-7, AC-F02-9)', () => {
  it('AC-F02-7: autosaves a draft, restores it after a remount and deletes it on save', async () => {
    const fake = fakeStore();

    const first = render(<RunReviewScreen session={SESSION} services={services(fake.store)} />);
    await screen.findByRole('button', { name: REVIEW_UI_EN.runReview.save });

    fireEvent.click(felt(5));
    fireEvent.click(rpe(8));

    await waitFor(() => {
      expect(fake.drafts).toHaveLength(1);
    });
    first.unmount();

    render(<RunReviewScreen session={SESSION} services={services(fake.store)} />);

    await waitFor(() => {
      expect(felt(5).getAttribute('aria-pressed')).toBe('true');
    });
    expect(rpe(8).getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(saveButton());

    await waitFor(() => {
      expect(fake.saved).toHaveLength(1);
    });

    expect(fake.deletedDrafts).toHaveLength(1);
    expect(fake.drafts).toHaveLength(0);
  });

  it('AC-F02-9: an existing review opens prefilled and keeps id/createdAt on save', async () => {
    const existing: RunReview = {
      id: '01J000000000000000000000R1',
      schemaVersion: 1,
      createdAt: '2026-12-05T04:00:00.000Z',
      updatedAt: '2026-12-05T04:00:00.000Z',
      deletedAt: null,
      plannedSessionId: SESSION_ID,
      activityId: null,
      sessionDate: '2026-12-06',
      reviewedAt: '2026-12-05T04:00:00.000Z',
      lateByHours: 0,
      feltStrength: 2,
      rpe: 9,
      painLabel: 'none',
      pain: [],
      painLevel: 'none',
      challenges: [],
    };
    const fake = fakeStore({ reviews: [existing] });

    await ready(fake, LATER);

    expect(felt(2).getAttribute('aria-pressed')).toBe('true');
    expect(rpe(9).getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(felt(3));
    fireEvent.click(saveButton());

    await waitFor(() => {
      expect(fake.saved).toHaveLength(1);
    });

    expect(fake.saved[0]?.id).toBe(existing.id);
    expect(fake.saved[0]?.createdAt).toBe(existing.createdAt);
    expect(fake.saved[0]?.updatedAt).toBe(LATER);
    expect(fake.saved[0]?.feltStrength).toBe(3);
    expect(fake.saved[0]?.lateByHours).toBeGreaterThan(existing.lateByHours);
  });

  it('surfaces one translated line when the store refuses the save and keeps the draft', async () => {
    const fake = fakeStore({ fail: 'save' });
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await ready(fake);
    fireEvent.click(felt(3));
    fireEvent.click(rpe(4));
    fireEvent.click(saveButton());

    const alert = await screen.findByRole('alert');

    expect(alert.textContent).toBe(REVIEW_UI_EN.runReview.errorStore);
    expect(alert.textContent).not.toContain('quota');
    expect(fake.deletedDrafts).toHaveLength(0);
    expect(fake.drafts).toHaveLength(1);
    expect(consoleError).not.toHaveBeenCalled();
  });
});

describe('skipped path (AC-F02-8)', () => {
  it('AC-F02-8: hides the quick fields, needs only a reason and stores null ratings', async () => {
    const fake = fakeStore();

    await ready(fake);
    openDetails();
    fireEvent.click(
      screen.getByRole('button', { name: REVIEW_TRANSLATION_EN.completionValues.skipped }),
    );

    expect(screen.queryByText(REVIEW_UI_EN.runReview.feltStrengthLegend)).toBeNull();
    expect(screen.queryByText(REVIEW_UI_EN.runReview.rpeLegend)).toBeNull();
    expect(screen.getByText(REVIEW_UI_EN.runReview.skippedNotice)).toBeTruthy();
    expect(saveButton()).toHaveProperty('disabled', true);

    fireEvent.click(
      screen.getByRole('button', { name: REVIEW_TRANSLATION_EN.completionReasons.tired }),
    );
    expect(saveButton()).toHaveProperty('disabled', false);

    fireEvent.click(saveButton());

    await waitFor(() => {
      expect(fake.saved).toHaveLength(1);
    });

    expect(fake.saved[0]?.completion).toBe('skipped');
    expect(fake.saved[0]?.completionReason).toBe('tired');
    expect(fake.saved[0]?.feltStrength).toBeNull();
    expect(fake.saved[0]?.rpe).toBeNull();
  });
});

describe('accessibility, privacy and layout (AC-F02-11)', () => {
  it('AC-F02-11: quick controls are 44 px native buttons with a pressed state and no fixed widths', async () => {
    const fake = fakeStore();

    await ready(fake);

    for (const button of [felt(1), rpe(1), saveButton(), detailsButton()]) {
      expect(button.tagName).toBe('BUTTON');
      expect(button.textContent?.trim()).not.toBe('');
      expect(button.getAttribute('style')).toBeNull();
      expect(button.className).toMatch(/min-h-11/);
    }

    for (const button of screen.getAllByRole('button')) {
      expect(button.className).toMatch(/min-h-11/);
      expect((button.textContent ?? '').trim()).not.toBe('');
    }

    for (const element of document.body.querySelectorAll('*')) {
      expect(element.className).not.toMatch(/(?:min-|max-)?w-\[\d+px\]/);
    }

    // The two quick controls sit in labelled groups with a visible legend.
    expect(screen.getByText(REVIEW_UI_EN.runReview.feltStrengthLegend)).toBeTruthy();
    expect(screen.getByText(REVIEW_UI_EN.runReview.rpeLegend)).toBeTruthy();
  });

  it('makes no network call and logs nothing while rendering or saving', async () => {
    const fake = fakeStore();
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const spies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
      vi.spyOn(console, method).mockImplementation(() => undefined),
    );

    await ready(fake);
    fireEvent.click(felt(3));
    fireEvent.click(rpe(4));
    fireEvent.click(saveButton());
    await screen.findByText(REVIEW_UI_EN.runReview.saved);

    for (const spy of spies) {
      expect(spy).not.toHaveBeenCalled();
    }

    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('says so honestly when the store cannot be read, without the error text', async () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const fake = fakeStore({ fail: 'load' });

    render(<RunReviewScreen session={SESSION} services={services(fake.store)} />);

    expect(await screen.findByText(REVIEW_UI_EN.homeCard.unavailable)).toBeTruthy();
    expect(document.body.textContent).not.toContain('storage offline');
    expect(consoleError).not.toHaveBeenCalled();
  });

  it('shows the review title as text, never as markup', async () => {
    const fake = fakeStore();
    const payload = '<img src=x onerror=alert(1)>';

    render(
      <RunReviewScreen session={{ ...SESSION, title: payload }} services={services(fake.store)} />,
    );

    await screen.findByRole('button', { name: REVIEW_UI_EN.runReview.save });

    expect(document.body.querySelector('img')).toBeNull();
    expect(document.body.querySelector('[onerror]')).toBeNull();
    expect(
      document.body.textContent?.includes(
        formatReviewUi(REVIEW_UI_EN.homeCard.title, { title: payload }),
      ),
    ).toBe(true);
  });
});
