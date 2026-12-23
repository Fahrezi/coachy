import {
  REVIEW_TRANSLATION_EN,
  strengthReviewSchema,
  type PlannedSession,
  type StrengthReview,
} from '@coach/shared';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState, type ReactElement } from 'react';
import { afterEach, describe, expect, it } from 'vitest';

import type { ReviewDraft } from '../draft';
import type { ReviewServices } from '../services';
import type { ReviewStore } from '../store';
import { REVIEW_UI_EN } from '../translation';
import { SessionReviewFields } from './SessionReviewFields';
import {
  buildStrengthReview,
  emptySessionReviewForm,
  exerciseFormFromReview,
  prefillExercises,
  strengthDueInstant,
  type SessionReviewFormState,
  type StrengthSessionFormState,
} from './sessionForm';
import { StrengthSessionScreen } from './StrengthSessionScreen';

const NOW = '2026-12-06T05:00:00.000Z';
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

function Fields(initial: SessionReviewFormState): ReactElement {
  const [value, setValue] = useState(initial);

  return <SessionReviewFields value={value} onChange={setValue} />;
}

function fullAfterSession(overrides: Partial<SessionReviewFormState> = {}): SessionReviewFormState {
  return {
    strengthFeel: 4,
    rpe: 7,
    energyBefore: 3,
    challenges: ['low_energy', 'form_breaking'],
    painLabel: 'pain',
    pain: [
      {
        area: 'knee',
        side: 'both',
        severity: 5,
        character: null,
        when: null,
        effect: 'changed_form',
      },
    ],
    note: 'felt <b>ok</b>',
    ...overrides,
  };
}

afterEach(() => {
  cleanup();
});

describe('SessionReviewFields — after-session block (REQ-F04-1, AC-F04-1)', () => {
  it('renders every field from the translation files and starts empty', () => {
    render(<Fields {...emptySessionReviewForm()} />);

    expect(screen.getByText(REVIEW_UI_EN.afterSession.heading)).toBeTruthy();
    expect(screen.getByText(REVIEW_UI_EN.afterSession.strengthFeelLegend)).toBeTruthy();
    expect(screen.getByText(REVIEW_UI_EN.afterSession.rpeLegend)).toBeTruthy();
    expect(screen.getByText(REVIEW_UI_EN.afterSession.energyBeforeLegend)).toBeTruthy();
    expect(screen.getByText(REVIEW_UI_EN.afterSession.challengesLegend)).toBeTruthy();
    expect(screen.getByText(REVIEW_UI_EN.painBlock.labelLegend)).toBeTruthy();
    expect(screen.getByLabelText(REVIEW_UI_EN.note.label)).toBeTruthy();

    for (const button of screen.getAllByRole('button')) {
      expect(button.getAttribute('aria-pressed')).toBe('false');
      expect(button.className).toContain('min-h-11');
    }

    // The same face labels as the run meter, from the shared option-label source.
    for (const label of Object.values(REVIEW_TRANSLATION_EN.feltStrength)) {
      expect(screen.getByRole('button', { name: label })).toBeTruthy();
    }
    for (const label of Object.values(REVIEW_TRANSLATION_EN.strengthChallenges)) {
      expect(screen.getByRole('button', { name: label })).toBeTruthy();
    }
  });

  it('caps challenges at four and announces the refusal', () => {
    render(<Fields {...emptySessionReviewForm()} />);

    const ids = ['low_energy', 'tired_from_run', 'form_breaking', 'balance', 'grip'] as const;
    const names = ids.map((id) => REVIEW_TRANSLATION_EN.strengthChallenges[id]);

    for (const name of names.slice(0, 4)) {
      fireEvent.click(screen.getByRole('button', { name }));
    }

    const fifth = screen.getByRole('button', { name: names[4] });

    expect(fifth.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(fifth);
    expect(fifth.getAttribute('aria-pressed')).toBe('false');
    expect(screen.getByText('You can pick up to 4')).toBeTruthy();
  });

  it('answers strengthFeel, rpe, energyBefore, pain and the note (controls stripped)', () => {
    render(<Fields {...emptySessionReviewForm()} />);

    fireEvent.click(
      screen.getByRole('button', { name: REVIEW_TRANSLATION_EN.feltStrength.strong }),
    );
    expect(
      screen
        .getByRole('button', { name: REVIEW_TRANSLATION_EN.feltStrength.strong })
        .getAttribute('aria-pressed'),
    ).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: /^6/ }));
    fireEvent.click(screen.getByRole('button', { name: '4' }));

    fireEvent.click(screen.getByRole('button', { name: REVIEW_TRANSLATION_EN.painLabels.pain }));
    expect(screen.getByLabelText(REVIEW_UI_EN.painBlock.area)).toBeTruthy();

    const note = screen.getByLabelText(REVIEW_UI_EN.note.label) as HTMLTextAreaElement;

    fireEvent.change(note, { target: { value: 'Hi\u0000 there' } });
    expect(note.value).toBe('Hi there');
  });

  it('composes a schema-valid StrengthReview with the derived painLevel and injected clock', () => {
    const form: StrengthSessionFormState = {
      template: 'A',
      exercises: prefillExercises({ template: 'A', lastReviews: [] })
        .slice(0, 1)
        .map(exerciseFormFromReview),
    };
    const result = buildStrengthReview({
      form,
      session: SESSION,
      now: NOW,
      timeZone: TIME_ZONE,
      dueInstant: strengthDueInstant(SESSION.date, TIME_ZONE),
      afterSession: fullAfterSession(),
    });

    expect(result.errors).toEqual([]);

    const review = result.review as StrengthReview;

    expect(strengthReviewSchema.safeParse(review).success).toBe(true);
    expect(review.plannedSessionId).toBe(SESSION_ID);
    expect(review.date).toBe(SESSION.date);
    expect(review.strengthFeel).toBe(4);
    expect(review.rpe).toBe(7);
    expect(review.energyBefore).toBe(3);
    expect(review.challenges).toEqual(['low_energy', 'form_breaking']);
    expect(review.painLabel).toBe('pain');
    expect(review.painLevel).toBe('pain');
    expect(review.note).toBe('felt <b>ok</b>');
    expect(review.reviewedAt).toBe(NOW);
    expect(review.lateByHours).toBe(0);
  });

  it('refuses out-of-range values instead of repairing them', () => {
    const form: StrengthSessionFormState = {
      template: 'A',
      exercises: prefillExercises({ template: 'A', lastReviews: [] })
        .slice(0, 1)
        .map(exerciseFormFromReview),
    };
    const base = {
      form,
      session: SESSION,
      now: NOW,
      timeZone: TIME_ZONE,
      dueInstant: strengthDueInstant(SESSION.date, TIME_ZONE),
    };

    const badFeel = buildStrengthReview({
      ...base,
      afterSession: fullAfterSession({ strengthFeel: 6 }),
    });

    expect(badFeel.review).toBeNull();
    expect(badFeel.errors.some((issue) => issue.path === 'strengthFeel')).toBe(true);

    const badNote = buildStrengthReview({
      ...base,
      afterSession: fullAfterSession({ note: 'x'.repeat(201) }),
    });

    expect(badNote.review).toBeNull();
    expect(badNote.errors.some((issue) => issue.path === 'note')).toBe(true);

    const badPain = buildStrengthReview({
      ...base,
      afterSession: fullAfterSession({ painLabel: 'pain', pain: [] }),
    });

    expect(badPain.review).toBeNull();
    expect(badPain.errors.some((issue) => issue.path === 'pain')).toBe(true);
  });
});

interface FakeStore {
  readonly store: ReviewStore;
  readonly drafts: ReviewDraft[];
  readonly saved: StrengthReview[];
  readonly deleted: string[];
}

function fakeStore(): FakeStore {
  const drafts: ReviewDraft[] = [];
  const saved: StrengthReview[] = [];
  const deleted: string[] = [];

  const store: ReviewStore = {
    listRunReviews: async () => [],
    saveRunReview: async () => undefined,
    listStrengthReviews: async () => [],
    saveStrengthReview: async (review) => {
      saved.push(review);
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
      deleted.push(id);
      const index = drafts.findIndex((draft) => draft.id === id);

      if (index >= 0) {
        drafts.splice(index, 1);
      }
    },
    listPlans: async () => [],
    listActivities: async () => [],
  };

  return { store, drafts, saved, deleted };
}

describe('StrengthSessionScreen — F04 save path (REQ-F04-2, AC-F04-2)', () => {
  it('saves a schema-valid StrengthReview and deletes its draft', async () => {
    const fake = fakeStore();
    const services: ReviewServices = { store: fake.store, now: () => NOW, timeZone: TIME_ZONE };

    render(<StrengthSessionScreen session={SESSION} services={services} />);

    await screen.findByText(REVIEW_UI_EN.afterSession.heading);
    fireEvent.click(
      screen.getByRole('button', { name: REVIEW_TRANSLATION_EN.feltStrength.strong }),
    );
    fireEvent.click(screen.getByRole('button', { name: /^6/ }));
    fireEvent.click(screen.getByRole('button', { name: REVIEW_TRANSLATION_EN.painLabels.none }));

    await waitFor(() => {
      expect(fake.drafts).toHaveLength(1);
    });

    fireEvent.click(screen.getByRole('button', { name: REVIEW_UI_EN.strengthSession.save }));

    await waitFor(() => {
      expect(fake.saved).toHaveLength(1);
    });

    expect(strengthReviewSchema.safeParse(fake.saved[0]).success).toBe(true);
    expect(fake.saved[0]?.strengthFeel).toBe(4);
    expect(fake.saved[0]?.painLabel).toBe('none');
    expect(fake.deleted).toHaveLength(1);
    expect(fake.drafts).toHaveLength(0);
  });
});
