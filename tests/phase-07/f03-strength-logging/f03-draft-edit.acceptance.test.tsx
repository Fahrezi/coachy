/**
 * F03 — draft autosave/restore, save, store failures and editing a saved review
 * (AC-F03-8; REQ-F03-7; Review §4 "Draft autosave" / "Edit"; DR-86).
 *
 * Contract under test:
 * - **every change** autosaves one draft row per `strength:<plannedSessionId>`
 *   target, validated by the F01 web-local draft schema, restored after a full
 *   unmount/remount and deleted once the review is saved;
 * - saving writes a record the shared `strengthReviewSchema` accepts — or, while the
 *   F04 after-session fields are absent (card §Risks), stages the form with an honest
 *   message and **keeps** its draft. What is never allowed: a schema-invalid record,
 *   a deleted draft with no saved record, or a silent nothing;
 * - a store rejection is said out loud in one honest line, keeps the draft, leaves
 *   the form usable, and never logs or calls the network (DR-86);
 * - reopening a saved review prefills the screen, keeps `id`/`createdAt`, advances
 *   `updatedAt` from the injected clock and recomputes `lateByHours` from the DR-87
 *   noon anchor (`2026-12-06` at `FIXED_NOW` = 25 h: the late case).
 */
/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest';
import { fireEvent, waitFor } from '@testing-library/react';
import { strengthReviewSchema } from '@coach/shared';

import { parseReviewDraft } from '../../../apps/web/src/reviews/draft';
import {
  FIXED_NOW,
  createF03Harness,
  lastReview,
  lastSavedReview,
  makeExerciseReview,
  makePlan,
  makeSet,
  setsIn,
  strengthTemplates,
  strengthToday,
  strengthYesterdaySession,
} from './f03-fixtures';
import {
  appConsoleCalls,
  confirmToggle,
  draftExercises,
  draftExercise,
  draftForm,
  exerciseCard,
  installTripwires,
  isDisabled,
  isPressed,
  liveMessages,
  renderStrengthScreen,
  repsInput,
  saveControl,
  setValue,
  visibleText,
  waitForDraft,
  waitForStrengthScreen,
  weightInput,
} from './f03-dom';

const TEMPLATE_A = strengthTemplates().A.exercises;

describe('AC-F03-8 — draft autosave and restore', () => {
  it('autosaves one draft row per strength:<id> target on every change, valid under the F01 draft schema', async () => {
    const session = strengthToday('A');
    const target = TEMPLATE_A[0] as (typeof TEMPLATE_A)[number];
    const harness = createF03Harness({ plans: [makePlan([session])] });
    const { container } = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(container);

    setValue(weightInput(exerciseCard(container, target.name), 1), '40');
    await waitFor(() => {
      expect(harness.savedDrafts.length, 'every change autosaves').toBeGreaterThanOrEqual(1);
    });

    setValue(weightInput(exerciseCard(container, target.name), 1), '45');
    fireEvent.click(confirmToggle(exerciseCard(container, target.name), 1));

    const draft = await waitForDraft(harness, (row) => {
      const sets = setsIn(draftExercise(row, target.exerciseId));

      return sets.some((set) => set.done === true && Number(set.weightKg) === 45);
    });

    expect(draft.targetKey, 'one draft per strength session (DR-86)').toBe(
      `strength:${session.id}`,
    );
    expect(draft.kind, 'the draft kind is strength').toBe('strength');
    expect(parseReviewDraft(draft), 'the draft row satisfies the F01 draft schema').not.toBeNull();
    expect(draftForm(draft).template, 'the draft remembers the template').toBe('A');
    expect(draftExercises(draft).length, 'the draft carries every exercise of the template').toBe(
      TEMPLATE_A.length,
    );

    const ids = new Set(harness.savedDrafts.map((row) => row.id));
    const keys = new Set(harness.savedDrafts.map((row) => row.targetKey));

    expect(harness.savedDrafts.length, 'more than one write happened').toBeGreaterThanOrEqual(2);
    expect(ids.size, `one draft row per target; ids ${[...ids].join(', ')}`).toBe(1);
    expect(keys.size, 'one target key').toBe(1);
    expect([...keys][0]).toBe(`strength:${session.id}`);
  });

  it('restores the draft after a full unmount and remount from the same store', async () => {
    const session = strengthToday('A');
    const target = TEMPLATE_A[0] as (typeof TEMPLATE_A)[number];
    const harness = createF03Harness({ plans: [makePlan([session])] });
    const first = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(first.container);

    setValue(weightInput(exerciseCard(first.container, target.name), 1), '60');
    setValue(repsInput(exerciseCard(first.container, target.name), 1), '10');
    fireEvent.click(confirmToggle(exerciseCard(first.container, target.name), 1));

    await waitForDraft(harness, (row) => {
      const sets = setsIn(draftExercise(row, target.exerciseId));

      return sets.some(
        (set) => set.done === true && Number(set.reps) === 10 && Number(set.weightKg) === 60,
      );
    });

    // Closing the app: a full unmount, then a fresh mount from the same store.
    first.unmount();

    const second = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(second.container);
    await waitFor(() => {
      const restored = exerciseCard(second.container, target.name);

      expect(isPressed(confirmToggle(restored, 1)), 'the restored set is confirmed').toBe(true);
      expect(Number(weightInput(restored, 1).value), 'the restored weight').toBe(60);
      expect(Number(repsInput(restored, 1).value), 'the restored reps').toBe(10);
    });
  });
});

describe('AC-F03-8 — saving deletes the draft, or stages and keeps it', () => {
  it('saves a schema-valid record and deletes its draft — or stages with an honest message and keeps the draft', async () => {
    const session = strengthToday('A');
    const target = TEMPLATE_A[0] as (typeof TEMPLATE_A)[number];
    const previous = lastReview(
      [makeExerciseReview(target.exerciseId, [makeSet({ setNo: 1, done: true })])],
      {
        plannedSessionId: session.id,
        date: session.date,
        template: 'A',
      },
    );
    const harness = createF03Harness({
      plans: [makePlan([session])],
      strengthReviews: [previous],
    });
    const { container } = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(container);

    setValue(weightInput(exerciseCard(container, target.name), 1), '65');
    await waitForDraft(harness, (row) =>
      setsIn(draftExercise(row, target.exerciseId)).some((set) => Number(set.weightKg) === 65),
    );

    expect(
      harness.rows.drafts.length,
      'a draft row is stored before the save',
    ).toBeGreaterThanOrEqual(1);

    const save = saveControl(container);
    expect(save, 'the screen offers a Save control').not.toBeNull();
    fireEvent.click(save as HTMLElement);

    await waitFor(() => {
      const wrote = harness.savedReviews.length > 0;
      const message = liveMessages(container).length > 0;
      const blocked = save !== null && isDisabled(save);

      if (!wrote && !message && !blocked) {
        throw new Error(
          `Save neither wrote a review nor said why: ${JSON.stringify(visibleText(container))}`,
        );
      }
    });

    if (harness.savedReviews.length > 0) {
      const review = lastSavedReview(harness);

      expect(review, 'a saved review exists').not.toBeNull();
      expect(
        strengthReviewSchema.safeParse(review).success,
        'the saved record satisfies the shared strengthReviewSchema',
      ).toBe(true);
      expect(review?.template).toBe('A');
      expect(review?.id, 'an edit keeps the record id').toBe(previous.id);
      expect(harness.calls, 'the draft is deleted through the store').toContain('deleteDraft');
      expect(harness.rows.drafts, 'the draft row is gone after a successful save').toHaveLength(0);
      return;
    }

    // Staged (the F04 after-session block owns the save): nothing written, draft kept.
    expect(harness.rows.strengthReviews.length, 'a staged save writes no review').toBe(1);
    expect(harness.calls, 'a staged save never deletes the draft').not.toContain('deleteDraft');
    expect(harness.rows.drafts.length, 'the draft survives a staged save').toBeGreaterThanOrEqual(
      1,
    );
  });

  it('says a store rejection out loud, keeps the draft and loses nothing (no console, no network)', async () => {
    const tripwires = installTripwires();
    const session = strengthToday('A');
    const target = TEMPLATE_A[0] as (typeof TEMPLATE_A)[number];
    const previous = lastReview(
      [makeExerciseReview(target.exerciseId, [makeSet({ setNo: 1, done: true })])],
      {
        plannedSessionId: session.id,
        date: session.date,
        template: 'A',
      },
    );
    const harness = createF03Harness({
      plans: [makePlan([session])],
      strengthReviews: [previous],
    });
    const { container } = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(container);

    // A draft write that fails is not a crash: the form keeps its value and stays usable.
    harness.failNext('saveDraft', new Error('synthetic draft failure'));
    setValue(weightInput(exerciseCard(container, target.name), 1), '70');
    await waitFor(() => {
      expect(
        Number(weightInput(exerciseCard(container, target.name), 1).value),
        'the form keeps its value after a draft failure',
      ).toBe(70);
    });
    expect(
      isPressed(confirmToggle(exerciseCard(container, target.name), 1)),
      'the confirmed set of the saved review is still confirmed',
    ).toBe(true);

    // A review write that fails: one honest line, nothing written, no echo of the error.
    harness.failNext('saveStrengthReview', new Error('synthetic quota failure'));
    const save = saveControl(container);

    if (save !== null && !isDisabled(save)) {
      fireEvent.click(save);
      await waitFor(() => {
        if (harness.savedReviews.length === 0 && liveMessages(container).length === 0) {
          throw new Error(
            `no honest message after a failed save; text: ${JSON.stringify(visibleText(container))}`,
          );
        }
      });

      if (harness.savedReviews.length === 0) {
        expect(liveMessages(container).join(' ')).not.toContain('synthetic quota failure');
        expect(
          harness.rows.strengthReviews.filter((review) => review.id === previous.id).length,
          'a refused save writes nothing',
        ).toBe(1);
      }
    }

    expect(appConsoleCalls(tripwires.consoleCalls), 'nothing is logged').toEqual([]);
    expect(tripwires.networkCalls, 'nothing leaves the device').toEqual([]);

    tripwires.restore();
  });
});

describe('AC-F03-8 — reopening a saved review: late, editable, updatedAt advanced', () => {
  it('reopens the saved review prefilled, keeps id/createdAt, advances updatedAt and stores lateByHours 25', async () => {
    const session = strengthYesterdaySession('A');
    const target = TEMPLATE_A[0] as (typeof TEMPLATE_A)[number];
    const existing = lastReview(
      [
        makeExerciseReview(target.exerciseId, [
          makeSet({ setNo: 1, reps: 8, weightKg: 40, done: true }),
          makeSet({ setNo: 2, reps: 8, weightKg: 40, done: true }),
          makeSet({ setNo: 3, reps: 8, weightKg: 40, done: true }),
        ]),
      ],
      {
        plannedSessionId: session.id,
        date: session.date,
        template: 'A',
        createdAt: '2026-12-06T06:00:00.000Z',
        updatedAt: '2026-12-06T06:00:00.000Z',
        reviewedAt: '2026-12-06T06:00:00.000Z',
        lateByHours: 25,
      },
    );
    const harness = createF03Harness({
      plans: [makePlan([session])],
      strengthReviews: [existing],
    });
    const { container } = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(container);
    await waitFor(() => {
      const card = exerciseCard(container, target.name);

      expect(Number(weightInput(card, 1).value), 'the saved review prefills the screen').toBe(40);
      expect(
        isPressed(confirmToggle(card, 1)),
        'a done set of the saved review is shown confirmed',
      ).toBe(true);
    });

    setValue(weightInput(exerciseCard(container, target.name), 1), '45');
    await waitForDraft(harness, (row) =>
      setsIn(draftExercise(row, target.exerciseId)).some((set) => Number(set.weightKg) === 45),
    );

    const save = saveControl(container);
    expect(save, 'the screen offers a Save control').not.toBeNull();
    fireEvent.click(save as HTMLElement);

    await waitFor(() => {
      if (lastSavedReview(harness) === null) {
        throw new Error(
          'AC-F03-8: reopening a saved strength review must save an edit — the record already ' +
            'carries the F04 after-session fields, so the split in §Risks does not apply. ' +
            `text: ${JSON.stringify(visibleText(container))}`,
        );
      }
    });

    const review = lastSavedReview(harness) as NonNullable<ReturnType<typeof lastSavedReview>>;

    expect(review.id, 'an edit, not a second record').toBe(existing.id);
    expect(review.createdAt, 'createdAt is kept').toBe(existing.createdAt);
    expect(review.updatedAt, 'updatedAt comes from the injected clock').toBe(FIXED_NOW);
    expect(
      Date.parse(review.updatedAt),
      'updatedAt advances past the stored value',
    ).toBeGreaterThan(Date.parse(existing.updatedAt));
    expect(review.reviewedAt).toBe(FIXED_NOW);
    expect(
      review.lateByHours,
      'recomputed from the 2026-12-06 noon anchor: 2026-12-07T06:00Z - 2026-12-06T05:00Z = 25 h',
    ).toBe(25);
    expect(
      review.exercises.find((exercise) => exercise.exerciseId === target.exerciseId)?.sets[0]
        ?.weightKg,
      'the edited weight is stored',
    ).toBe(45);
    expect(strengthReviewSchema.safeParse(review).success, JSON.stringify(review)).toBe(true);
    expect(harness.rows.drafts, 'the draft is deleted after the edit is saved').toHaveLength(0);
  });
});
