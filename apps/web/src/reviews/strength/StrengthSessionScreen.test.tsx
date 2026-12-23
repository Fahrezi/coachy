import { REVIEW_TRANSLATION_EN, type PlannedSession, type StrengthReview } from '@coach/shared';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';

import type { ReviewDraft } from '../draft';
import type { ReviewServices } from '../services';
import type { ReviewStore } from '../store';
import { REVIEW_UI_EN, formatReviewUi } from '../translation';
import { StrengthSessionScreen } from './StrengthSessionScreen';

/**
 * The 7C strength session screen (REQ-F03-1 … REQ-F03-10, AC-F03-2 … AC-F03-9).
 *
 * Every case drives the real component with a fake store and a fixed clock: nothing here touches
 * IndexedDB, the network or the wall clock, and no real health data is used.
 */

const UI = REVIEW_UI_EN.strengthSession;
const NOW = '2026-12-06T05:00:00.000Z';
const LATER = '2026-12-07T09:30:00.000Z';
const TIME_ZONE = 'Asia/Jakarta';
const SESSION_ID = '01J000000000000000000000S1';

const SESSION: PlannedSession = {
  id: SESSION_ID,
  weekNo: 1,
  day: 'sun',
  date: '2026-12-06',
  slot: 'strength',
  kind: 'strength',
  title: 'Strength A',
  plannedDistanceM: 0,
  targets: [],
  strengthTemplate: 'A',
  templateSessionId: 'strength-a',
};

const SESSION_WITHOUT_TEMPLATE: PlannedSession = {
  ...SESSION,
  strengthTemplate: null,
};

/** A stored strength review of three exercises of template A (after-session block filled). */
function savedReview(overrides: Partial<StrengthReview> = {}): StrengthReview {
  return {
    id: '01J000000000000000000000R1',
    schemaVersion: 1,
    createdAt: NOW,
    updatedAt: NOW,
    deletedAt: null,
    plannedSessionId: SESSION_ID,
    date: SESSION.date,
    template: 'A',
    exercises: [
      {
        exerciseId: 'squat-or-leg-press',
        sets: [
          { setNo: 1, plannedReps: 8, plannedWeightKg: null, reps: 8, weightKg: 0, done: false },
          { setNo: 2, plannedReps: 8, plannedWeightKg: null, reps: 8, weightKg: 0, done: false },
          { setNo: 3, plannedReps: 8, plannedWeightKg: null, reps: 8, weightKg: 0, done: false },
        ],
      },
      {
        exerciseId: 'romanian-deadlift',
        sets: [
          { setNo: 1, plannedReps: 8, plannedWeightKg: null, reps: 8, weightKg: 0, done: false },
          { setNo: 2, plannedReps: 8, plannedWeightKg: null, reps: 8, weightKg: 0, done: false },
          { setNo: 3, plannedReps: 8, plannedWeightKg: null, reps: 8, weightKg: 0, done: false },
        ],
      },
      {
        exerciseId: 'bulgarian-split-squat',
        sets: [
          { setNo: 1, plannedReps: 8, plannedWeightKg: null, reps: 8, weightKg: 0, done: false },
          { setNo: 2, plannedReps: 8, plannedWeightKg: null, reps: 8, weightKg: 0, done: false },
          { setNo: 3, plannedReps: 8, plannedWeightKg: null, reps: 8, weightKg: 0, done: false },
        ],
      },
    ],
    strengthFeel: 3,
    rpe: 6,
    challenges: [],
    painLabel: 'none',
    pain: [],
    painLevel: 'none',
    reviewedAt: NOW,
    lateByHours: 0,
    ...overrides,
  };
}

interface FakeStore {
  readonly store: ReviewStore;
  readonly drafts: ReviewDraft[];
  readonly saved: StrengthReview[];
  readonly deletedDrafts: string[];
}

function fakeStore(
  seed: {
    reviews?: StrengthReview[];
    drafts?: ReviewDraft[];
    fail?: 'save' | 'load';
  } = {},
): FakeStore {
  const reviews = [...(seed.reviews ?? [])];
  const drafts = [...(seed.drafts ?? [])];
  const saved: StrengthReview[] = [];
  const deletedDrafts: string[] = [];
  const fail = seed.fail;

  const store: ReviewStore = {
    listRunReviews: async () => [],
    saveRunReview: async () => undefined,
    listStrengthReviews: async () => {
      if (fail === 'load') {
        throw new Error('storage offline');
      }

      return reviews.map((review) => ({ ...review }));
    },
    saveStrengthReview: async (review) => {
      if (fail === 'save') {
        throw new Error('quota exceeded');
      }

      saved.push(review);

      const index = reviews.findIndex((row) => row.id === review.id);

      if (index >= 0) {
        reviews[index] = review;
      } else {
        reviews.push(review);
      }
    },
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

  return { store, drafts, saved, deletedDrafts };
}

function services(store: ReviewStore, now = NOW): ReviewServices {
  return { store, now: () => now, timeZone: TIME_ZONE };
}

function renderScreen(
  fake: FakeStore,
  session: PlannedSession = SESSION,
  now = NOW,
): ReturnType<typeof render> {
  return render(<StrengthSessionScreen session={session} services={services(fake.store, now)} />);
}

/** The card (section) of one exercise, so the set rows of two exercises never mix. */
function cardFor(name: string): HTMLElement {
  const heading = screen.getByRole('heading', { level: 3, name });

  return heading.closest('section') as HTMLElement;
}

function setLabel(template: string, setNo: number): string {
  return formatReviewUi(template, { set: String(setNo) });
}

function inputIn(card: HTMLElement, template: string, setNo: number): HTMLInputElement {
  const ariaLabel = setLabel(template, setNo);
  const input = Array.from(card.querySelectorAll('input')).find(
    (candidate) => candidate.getAttribute('aria-label') === ariaLabel,
  );

  if (input === undefined) {
    throw new Error(`no input labelled "${ariaLabel}"`);
  }

  return input;
}

function weightInput(card: HTMLElement, setNo: number): HTMLInputElement {
  return inputIn(card, UI.weightLabel, setNo);
}

function buttonNamed(card: HTMLElement, name: string): HTMLElement {
  const button = Array.from(card.querySelectorAll('button')).find(
    (candidate) =>
      candidate.getAttribute('aria-label') === name || candidate.textContent?.trim() === name,
  );

  if (button === undefined) {
    throw new Error(`no button named "${name}"`);
  }

  return button;
}

function confirmButton(card: HTMLElement, setNo: number): HTMLElement {
  return buttonNamed(card, setLabel(UI.confirmSet, setNo));
}

afterEach(() => {
  cleanup();
});

describe('StrengthSessionScreen — template, prefill and sets (REQ-F03-2 … REQ-F03-4)', () => {
  it('resolves the template from the session, prefilled from last reviews with empty weights', async () => {
    const fake = fakeStore({
      reviews: [
        savedReview({
          id: '01J000000000000000000000R0',
          plannedSessionId: '01J000000000000000000000S0',
          exercises: [
            {
              exerciseId: 'squat-or-leg-press',
              sets: [
                {
                  setNo: 1,
                  plannedReps: 8,
                  plannedWeightKg: null,
                  reps: 8,
                  weightKg: 45,
                  done: true,
                },
              ],
            },
          ],
        }),
      ],
    });

    renderScreen(fake);

    expect(
      await screen.findByRole('heading', { level: 3, name: 'Squat or leg press' }),
    ).toBeTruthy();
    expect(screen.queryByText(UI.templateLegend)).toBeNull();
    expect(screen.getByText(formatReviewUi(UI.templateChosen, { template: 'A' }))).toBeTruthy();
    expect(screen.getAllByText('planned 3 x 8').length).toBeGreaterThan(0);
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(5);

    // The last completed set prefilled reps and weight; the other exercises keep an empty weight.
    expect(weightInput(cardFor('Squat or leg press'), 1).value).toBe('45');
    expect(weightInput(cardFor('Romanian deadlift'), 1).value).toBe('');
  });

  it('shows the A/B/C picker when the session carries no template and stores the chosen one', async () => {
    const fake = fakeStore();

    renderScreen(fake, SESSION_WITHOUT_TEMPLATE);

    expect(await screen.findByText(UI.templateLegend)).toBeTruthy();
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull();

    for (const template of ['A', 'B', 'C'] as const) {
      expect(
        screen.getByRole('button', {
          name: formatReviewUi(UI.templateOption, { template }),
        }),
      ).toBeTruthy();
    }

    fireEvent.click(
      screen.getByRole('button', { name: formatReviewUi(UI.templateOption, { template: 'B' }) }),
    );

    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(6);
    expect(
      screen.getByRole('heading', { level: 3, name: 'Dead bug or Pallof press' }),
    ).toBeTruthy();

    await waitFor(() => {
      expect(fake.drafts[0]?.form.template).toBe('B');
    });
  });

  it('confirms and edits sets, adds and removes one, and saves the chosen weights in the draft', async () => {
    const fake = fakeStore();

    renderScreen(fake);

    await screen.findByRole('heading', { level: 3, name: 'Squat or leg press' });

    fireEvent.change(weightInput(cardFor('Squat or leg press'), 1), { target: { value: '40' } });
    fireEvent.click(confirmButton(cardFor('Squat or leg press'), 1));
    expect(confirmButton(cardFor('Squat or leg press'), 1).getAttribute('aria-pressed')).toBe(
      'true',
    );

    fireEvent.click(buttonNamed(cardFor('Squat or leg press'), UI.addSet));
    expect(weightInput(cardFor('Squat or leg press'), 4).value).toBe('40');

    fireEvent.click(buttonNamed(cardFor('Squat or leg press'), setLabel(UI.removeSet, 4)));

    await waitFor(() => {
      const stored = fake.drafts[0]?.form.exercises?.[0];

      expect(stored?.sets).toHaveLength(3);
      expect(stored?.sets[0]).toMatchObject({ reps: 8, weightKg: 40, done: true });
    });
  });

  it('skips an exercise with a reason and un-skips it back', async () => {
    const fake = fakeStore();

    renderScreen(fake);

    await screen.findByRole('heading', { level: 3, name: 'Squat or leg press' });

    fireEvent.click(buttonNamed(cardFor('Squat or leg press'), UI.skipExercise));
    expect(cardFor('Squat or leg press').querySelectorAll('input')).toHaveLength(0);

    fireEvent.click(buttonNamed(cardFor('Squat or leg press'), UI.skipReasons.pain));

    await waitFor(() => {
      expect(fake.drafts[0]?.form.exercises?.[0]).toMatchObject({
        skipped: true,
        skipReason: 'pain',
        sets: [],
        jointDiscomfort: null,
      });
    });

    fireEvent.click(buttonNamed(cardFor('Squat or leg press'), UI.unskip));
    expect(weightInput(cardFor('Squat or leg press'), 1)).toBeTruthy();
  });
});

describe('StrengthSessionScreen — draft, save and edit (REQ-F03-7, AC-F03-8)', () => {
  it('autosaves one draft per target and restores it after a remount', async () => {
    const fake = fakeStore();
    const first = renderScreen(fake);

    await screen.findByRole('heading', { level: 3, name: 'Squat or leg press' });
    fireEvent.change(weightInput(cardFor('Squat or leg press'), 1), { target: { value: '52.5' } });

    await waitFor(() => {
      expect(fake.drafts).toHaveLength(1);
    });

    expect(fake.drafts[0]?.targetKey).toBe(`strength:${SESSION_ID}`);
    expect(fake.drafts[0]?.kind).toBe('strength');

    first.unmount();
    renderScreen(fake);

    await waitFor(() => {
      expect(weightInput(cardFor('Squat or leg press'), 1).value).toBe('52.5');
    });
    expect(fake.drafts).toHaveLength(1);
  });

  it('stages a new session instead of inventing the after-session block (F04 owns the write)', async () => {
    const fake = fakeStore();

    renderScreen(fake);

    await screen.findByRole('heading', { level: 3, name: 'Squat or leg press' });
    fireEvent.change(weightInput(cardFor('Squat or leg press'), 1), { target: { value: '40' } });
    fireEvent.click(confirmButton(cardFor('Squat or leg press'), 1));
    fireEvent.click(screen.getByRole('button', { name: UI.save }));

    expect((await screen.findByRole('status')).textContent).toBe(UI.staged);
    expect(fake.saved).toHaveLength(0);
    expect(fake.deletedDrafts).toHaveLength(0);
    expect(fake.drafts).toHaveLength(1);
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('reopens a saved review prefilled and saves the edit with updatedAt advanced', async () => {
    const existing = savedReview();
    const fake = fakeStore({
      reviews: [existing],
      drafts: [
        {
          id: '01J000000000000000000000D1',
          schemaVersion: 1,
          createdAt: NOW,
          updatedAt: NOW,
          deletedAt: null,
          targetKey: `strength:${SESSION_ID}`,
          kind: 'strength',
          form: { template: 'A' },
        },
      ],
    });

    renderScreen(fake, SESSION, LATER);

    await screen.findByRole('heading', { level: 3, name: 'Squat or leg press' });
    // The record wins over the leftover draft: its three exercises are shown, not the template's five.
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(3);

    fireEvent.change(weightInput(cardFor('Squat or leg press'), 1), { target: { value: '42.5' } });
    fireEvent.click(confirmButton(cardFor('Squat or leg press'), 1));
    fireEvent.click(screen.getByRole('button', { name: UI.save }));

    await waitFor(() => {
      expect(fake.saved).toHaveLength(1);
    });

    const stored = fake.saved[0];

    expect(stored?.id).toBe(existing.id);
    expect(stored?.createdAt).toBe(existing.createdAt);
    expect(stored?.updatedAt).toBe(LATER);
    expect(stored?.strengthFeel).toBe(existing.strengthFeel);
    expect(stored?.rpe).toBe(existing.rpe);
    expect(stored?.exercises[0]?.sets[0]).toMatchObject({ weightKg: 42.5, done: true });
    expect(fake.deletedDrafts).toEqual(['01J000000000000000000000D1']);
    expect(screen.getByRole('status').textContent).toBe(UI.saved);
  });

  it('keeps the draft and says so when the store rejects the save', async () => {
    const fake = fakeStore({ reviews: [savedReview()], fail: 'save' });

    renderScreen(fake);

    await screen.findByRole('heading', { level: 3, name: 'Squat or leg press' });
    fireEvent.change(weightInput(cardFor('Squat or leg press'), 1), { target: { value: '40' } });
    fireEvent.click(screen.getByRole('button', { name: UI.save }));

    expect((await screen.findByRole('alert')).textContent).toBe(UI.errorStore);
    expect(fake.deletedDrafts).toHaveLength(0);
    expect(fake.drafts).toHaveLength(1);
  });

  it('shows one honest line when the store cannot be read, and renders no form', async () => {
    const fake = fakeStore({ fail: 'load' });

    renderScreen(fake);

    expect(await screen.findByText(REVIEW_UI_EN.homeCard.unavailable)).toBeTruthy();
    expect(screen.queryByRole('button')).toBeNull();
  });
});

describe('StrengthSessionScreen — accessibility, layout and wording (REQ-F03-8, AC-F03-10)', () => {
  it('labels every control, keeps every tap target at 44 px and renders names as text', async () => {
    const payload = '<script>alert(1)</script>';
    const fake = fakeStore({
      reviews: [
        savedReview({
          exercises: [{ exerciseId: payload, sets: [] }, ...savedReview().exercises],
        }),
      ],
    });

    const { container } = renderScreen(fake);

    await screen.findByRole('heading', { level: 3, name: payload });

    // The untrusted exercise id is rendered as text: no element is ever injected.
    expect(container.querySelector('script')).toBeNull();

    const buttons = screen.getAllByRole('button');

    expect(buttons.length).toBeGreaterThan(0);

    for (const button of buttons) {
      expect(button.className).toContain('min-h-11');
      expect((button.textContent ?? button.getAttribute('aria-label') ?? '').trim()).not.toBe('');
    }

    for (const input of container.querySelectorAll('input, select')) {
      expect(input.className).toContain('min-h-11');
      expect(
        (input.getAttribute('aria-label') ?? input.closest('label')?.textContent ?? '').trim(),
      ).not.toBe('');
    }

    // No fixed width above 320 px, and every option label comes from the shared translation file.
    expect(container.innerHTML).not.toMatch(/(?:min-|max-)?w-\[(\d+)px\]/);
    expect(
      screen.getAllByRole('button', { name: REVIEW_TRANSLATION_EN.strengthForm.clean }).length,
    ).toBeGreaterThan(0);
  });
});

describe('StrengthSessionScreen — interaction count (REQ-F03-9, AC-F03-9)', () => {
  it('completes three exercises of three sets in 25 taps/inputs (≤ 40)', async () => {
    const fake = fakeStore({ reviews: [savedReview()] });
    const names = ['Squat or leg press', 'Romanian deadlift', 'Bulgarian split squat'];
    let count = 0;

    renderScreen(fake);
    await screen.findByRole('heading', { level: 3, name: 'Squat or leg press' });
    expect(screen.getAllByRole('heading', { level: 3 }).map((node) => node.textContent)).toEqual(
      names,
    );

    for (const name of names) {
      for (const setNo of [1, 2, 3]) {
        fireEvent.change(weightInput(cardFor(name), setNo), { target: { value: '40' } });
        count += 1;
        fireEvent.click(confirmButton(cardFor(name), setNo));
        count += 1;
      }

      // The two quick effort answers, one tap each.
      fireEvent.click(buttonNamed(cardFor(name), UI.repsInReserveOrMore));
      count += 1;
      fireEvent.click(buttonNamed(cardFor(name), UI.extraSetsOrMore));
      count += 1;
    }

    // The whole session is in the draft before Save (autosaved on every change).
    const draft = await waitFor(() => {
      const row = fake.drafts[0];
      const stored = row?.form.exercises ?? [];

      expect(stored).toHaveLength(3);
      expect(stored.every((exercise) => exercise.repsInReserve === 4)).toBe(true);
      expect(stored.every((exercise) => exercise.extraSetsPossible === 3)).toBe(true);
      expect(
        stored.every(
          (exercise) => exercise.sets.length === 3 && exercise.sets.every((set) => set.done),
        ),
      ).toBe(true);

      return row;
    });

    expect(draft?.targetKey).toBe(`strength:${SESSION_ID}`);

    fireEvent.click(screen.getByRole('button', { name: UI.save }));
    count += 1;

    expect(count).toBe(25);
    expect(count).toBeLessThanOrEqual(40);

    // The saved record carries all nine confirmed sets (the draft is deleted on save).
    await waitFor(() => {
      expect(fake.saved).toHaveLength(1);
    });
    expect(fake.saved[0]?.exercises).toHaveLength(3);
    expect(fake.deletedDrafts).toHaveLength(1);
  });
});
