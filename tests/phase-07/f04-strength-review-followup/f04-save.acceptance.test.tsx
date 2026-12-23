/**
 * F04 — saving the composed strength review (AC-F04-2; REQ-F04-2, REQ-F04-8; DR-86, DR-87).
 *
 * Contract under test (Save on the F03 strength screen, which F04 completes):
 * - saving composes the F03 exercise payload with the §3.3 block through
 *   `strengthReviewSchema`: the record carries `plannedSessionId`, `template`, `date`,
 *   `reviewedAt` from the injected clock and `lateByHours` from the DR-87 noon anchor;
 * - the record's draft is **deleted** on a successful save and **kept** when the store
 *   rejects the write (one honest line, no echo, no log, no network);
 * - the derived `painLevel` is computed from the stored pain entries — never typed by the
 *   user — and the note is stored sanitized (control characters stripped, script text inert);
 * - a skipped exercise is stored skipped (no sets, reason kept) while the rest of the session
 *   and the block are stored;
 * - editing a saved review keeps its `id`/`createdAt`, advances `updatedAt`, prefills the
 *   saved after-session block and stores the new answers;
 * - a late session stores `lateByHours` recomputed from its own noon anchor (`2026-12-06` at
 *   `FIXED_NOW` = 25 h).
 *
 * Everything is injected (DR-86): the fake store records what was actually written, the clock
 * is `FIXED_NOW` and the zone `Asia/Jakarta`. jsdom, not a browser (DR-85).
 */
/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest';
import { fireEvent, waitFor } from '@testing-library/react';

import {
  derivePainLevel,
  strengthReviewSchema,
  strengthSkipReasonSchema,
  type StrengthReview,
} from '@coach/shared';

import {
  FIXED_NOW,
  TEMPLATE_A,
  ULID_PATTERN,
  XSS_NOTE,
  afterSessionBlock,
  completedSessionForm,
  composeStrengthReview,
  createF04Harness,
  draftForSession,
  existingReviewFor,
  makePlan,
  strengthSessionToday,
  strengthSessionYesterday,
} from './f04-fixtures';
import {
  answerAfterSession,
  appConsoleCalls,
  chooseSkipReason,
  clickSave,
  completeAllSets,
  completeFirstSet,
  exerciseCard,
  feltStrengthButton,
  installTripwires,
  isPressed,
  liveMessages,
  noteField,
  renderStrengthScreen,
  skipControl,
  visibleText,
  waitForSavedReview,
  waitForStrengthScreen,
} from './f04-dom';

const SKIP_REASONS = [...strengthSkipReasonSchema.options];

describe('AC-F04-2 — a new session saves a schema-valid StrengthReview composed with the block', () => {
  it('saves the full session with strengthFeel, rpe, energyBefore, challenges and note; keeps the envelope and deletes its draft', async () => {
    const session = strengthSessionToday('A');
    const harness = createF04Harness({
      plans: [makePlan([session])],
      drafts: [draftForSession(session)],
    });
    const { container } = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(container);
    await completeAllSets(container, 40);
    answerAfterSession(container, {
      strengthFeel: 4,
      rpe: 7,
      energyBefore: 4,
      challenges: ['low_energy', 'grip'],
      painLabel: 'none',
      note: 'felt strong, grip was fine',
    });
    clickSave(container);
    await waitForSavedReview(harness);

    const saved = harness.savedReviews[0] as StrengthReview;

    expect(
      strengthReviewSchema.safeParse(saved).success,
      `the saved record must satisfy strengthReviewSchema: ${JSON.stringify(saved)}`,
    ).toBe(true);
    expect(saved.strengthFeel, 'strengthFeel 4').toBe(4);
    expect(saved.rpe, 'rpe 7').toBe(7);
    expect(saved.energyBefore, 'energyBefore 4').toBe(4);
    expect([...saved.challenges].sort(), 'the chosen strength challenges').toEqual([
      'grip',
      'low_energy',
    ]);
    expect(saved.painLabel, 'no pain').toBe('none');
    expect(saved.pain).toEqual([]);
    expect(saved.painLevel).toBe('none');
    expect(saved.note, 'the note is stored').toBe('felt strong, grip was fine');

    expect(saved.plannedSessionId, 'the record names its planned session').toBe(session.id);
    expect(saved.template, 'the template').toBe('A');
    expect(saved.date, 'the session date').toBe(session.date);
    expect(saved.reviewedAt, 'reviewedAt comes from the injected clock').toBe(FIXED_NOW);
    expect(saved.createdAt).toBe(FIXED_NOW);
    expect(saved.updatedAt).toBe(FIXED_NOW);
    expect(saved.schemaVersion).toBe(1);
    expect(saved.deletedAt).toBeNull();
    expect(ULID_PATTERN.test(saved.id), `the id ${saved.id} is a ULID`).toBe(true);
    expect(
      saved.lateByHours,
      '2026-12-07T06:00Z is 1 h past the DR-87 noon anchor (2026-12-07T05:00Z)',
    ).toBe(1);
    expect(saved.exercises, 'every template exercise reaches the record').toHaveLength(
      TEMPLATE_A.length,
    );
    expect(
      saved.exercises.every(
        (exercise) =>
          exercise.sets.length === 3 &&
          exercise.sets.every((set) => set.done === true && set.weightKg === 40),
      ),
      'the confirmed sets are stored with the F03 payload',
    ).toBe(true);

    expect(
      harness.deletedDraftIds.length,
      'REQ-F04-2: the record draft is deleted on save',
    ).toBeGreaterThanOrEqual(1);
    expect(harness.calls, 'the delete goes through the store').toContain('deleteDraft');
    expect(
      harness.rows.drafts.filter((row) => row.targetKey === `strength:${session.id}`),
      'no draft row of this session survives a successful save',
    ).toEqual([]);
  });

  it('derives painLevel from the stored pain entries and keeps a script payload in the note as inert text', async () => {
    const session = strengthSessionToday('A');
    const harness = createF04Harness({ plans: [makePlan([session])] });
    const { container } = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(container);
    await completeFirstSet(container, TEMPLATE_A[0]?.name ?? '');

    const note = `ache ${XSS_NOTE} end`;

    answerAfterSession(container, {
      strengthFeel: 2,
      rpe: 9,
      challenges: [],
      painLabel: 'pain',
      pain: { area: 'knee', side: 'left', severity: 2, effect: 'none' },
      note,
    });
    clickSave(container);
    await waitForSavedReview(harness);

    const saved = harness.savedReviews[0] as StrengthReview;

    expect(strengthReviewSchema.safeParse(saved).success, JSON.stringify(saved)).toBe(true);
    expect(saved.pain, 'the pain entry is stored').toHaveLength(1);
    expect(saved.pain[0]?.area).toBe('knee');
    expect(saved.pain[0]?.side).toBe('left');
    expect(saved.pain[0]?.severity).toBe(2);
    expect(saved.pain[0]?.effect).toBe('none');
    expect(
      saved.painLevel,
      'painLevel is derived (severity 2 + ache + effect none is a niggle), never typed',
    ).toBe('niggle');
    expect(saved.painLevel, 'painLevel equals derivePainLevel(pain)').toBe(
      derivePainLevel(saved.pain),
    );
    expect(saved.note, 'the note keeps its text').toBe(note);
    expect(
      container.querySelectorAll('script, img, iframe, object, embed'),
      'the script payload never becomes markup',
    ).toHaveLength(0);
    expect(
      saved.exercises.find((exercise) => exercise.exerciseId === TEMPLATE_A[0]?.exerciseId)?.sets[0]
        ?.done,
      'the logged set is stored with the block',
    ).toBe(true);
  });
});

describe('AC-F04-2 — skip, edit and late compose with the block', () => {
  it('stores a skipped exercise as skipped (no sets, reason kept) while the rest of the session and the block are stored', async () => {
    const session = strengthSessionToday('A');
    const harness = createF04Harness({ plans: [makePlan([session])] });
    const { container } = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(container);

    const skipped = TEMPLATE_A[0];
    const skippedName = skipped?.name ?? '';

    fireEvent.click(skipControl(exerciseCard(container, skippedName)));
    const chosenReason = chooseSkipReason(exerciseCard(container, skippedName));

    await completeFirstSet(container, TEMPLATE_A[1]?.name ?? '', 40);
    answerAfterSession(container, {
      strengthFeel: 4,
      rpe: 6,
      challenges: ['time_short'],
      painLabel: 'none',
      note: 'skipped the squat',
    });
    clickSave(container);
    await waitForSavedReview(harness);

    const saved = harness.savedReviews[0] as StrengthReview;

    expect(strengthReviewSchema.safeParse(saved).success, JSON.stringify(saved)).toBe(true);

    const skippedRecord = saved.exercises.find(
      (exercise) => exercise.exerciseId === skipped?.exerciseId,
    );

    expect(skippedRecord?.skipped, 'the skipped exercise is stored skipped').toBe(true);
    expect(skippedRecord?.sets ?? [], 'REQ-F03-5: a skipped exercise clears its sets').toEqual([]);
    expect(SKIP_REASONS, 'a skip reason is stored').toContain(skippedRecord?.skipReason);

    if (chosenReason !== null) {
      expect(skippedRecord?.skipReason, 'the chosen skip reason is the stored one').toBe(
        chosenReason,
      );
    }

    expect(saved.exercises, 'every template exercise is still in the record').toHaveLength(
      TEMPLATE_A.length,
    );
    expect(
      saved.exercises.filter((exercise) => exercise.skipped === true),
      'only the skipped exercise is marked skipped',
    ).toHaveLength(1);
    expect(saved.strengthFeel, 'the after-session block is stored beside the skip').toBe(4);
    expect(saved.challenges).toEqual(['time_short']);
    expect(saved.note).toBe('skipped the squat');
  });

  it('edits a saved review: keeps id/createdAt, advances updatedAt, prefills the block and stores the new answers', async () => {
    const session = strengthSessionToday('A');
    const existing = existingReviewFor(session);
    const harness = createF04Harness({
      plans: [makePlan([session])],
      strengthReviews: [existing],
    });
    const { container } = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(container);
    await waitFor(() => {
      expect(
        isPressed(feltStrengthButton(container, 2)),
        'the saved strengthFeel opens prefilled',
      ).toBe(true);
      expect(noteField(container).value, 'the saved note opens prefilled').toBe('earlier note');
    });

    fireEvent.click(feltStrengthButton(container, 4));
    await waitFor(() => {
      expect(isPressed(feltStrengthButton(container, 4)), 'the new answer is selected').toBe(true);
    });

    clickSave(container);
    await waitForSavedReview(harness);

    const saved = harness.savedReviews[0] as StrengthReview;

    expect(strengthReviewSchema.safeParse(saved).success, JSON.stringify(saved)).toBe(true);
    expect(saved.id, 'an edit, not a second record').toBe(existing.id);
    expect(saved.createdAt, 'createdAt is kept').toBe(existing.createdAt);
    expect(saved.updatedAt, 'updatedAt comes from the injected clock').toBe(FIXED_NOW);
    expect(Date.parse(saved.updatedAt)).toBeGreaterThan(Date.parse(existing.updatedAt));
    expect(saved.reviewedAt).toBe(FIXED_NOW);
    expect(saved.strengthFeel, 'the edited answer is stored').toBe(4);
    expect(saved.rpe, 'an untouched block answer is kept').toBe(existing.rpe);
    expect(saved.energyBefore, 'an untouched block answer is kept').toBe(existing.energyBefore);
    expect([...saved.challenges].sort(), 'an untouched block answer is kept').toEqual(
      [...existing.challenges].sort(),
    );
    expect(saved.note, 'the saved note survives an edit').toBe('earlier note');
    expect(saved.plannedSessionId).toBe(session.id);
    expect(saved.date).toBe(session.date);
  });

  it('stores lateByHours from the session’s own noon anchor (2026-12-06 at FIXED_NOW = 25 h)', async () => {
    const session = strengthSessionYesterday('A');
    const harness = createF04Harness({
      plans: [makePlan([session])],
      drafts: [draftForSession(session)],
    });
    const { container } = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(container);
    await completeFirstSet(container, TEMPLATE_A[0]?.name ?? '', 40);
    answerAfterSession(container, {
      strengthFeel: 4,
      rpe: 6,
      painLabel: 'none',
      note: 'late session',
    });
    clickSave(container);
    await waitForSavedReview(harness);

    const saved = harness.savedReviews[0] as StrengthReview;

    expect(strengthReviewSchema.safeParse(saved).success, JSON.stringify(saved)).toBe(true);
    expect(saved.date, 'the late session date').toBe('2026-12-06');
    expect(
      saved.lateByHours,
      '2026-12-07T06:00Z - 2026-12-06T05:00Z (noon anchor in Asia/Jakarta) = 25 h',
    ).toBe(25);
    expect(saved.reviewedAt, 'reviewedAt is the injected clock').toBe(FIXED_NOW);
    expect(saved.strengthFeel).toBe(4);
    expect(saved.note).toBe('late session');
  });
});

describe('AC-F04-2 — buildStrengthReview composes the F03 payload with the block through strengthReviewSchema', () => {
  it('composes a schema-valid new record for a valid block and never returns an invalid one for a block missing strengthFeel', () => {
    const session = strengthSessionToday('A');
    const ok = composeStrengthReview({
      form: completedSessionForm('A', 45),
      session,
      after: afterSessionBlock({
        strengthFeel: 4,
        rpe: 7,
        energyBefore: 4,
        challenges: ['low_energy'],
        painLabel: 'none',
        note: 'composed',
      }),
    });
    const review = (ok.review ?? null) as StrengthReview | null;

    expect(
      review,
      `a valid block must compose a review; errors: ${JSON.stringify(ok.errors)}`,
    ).not.toBeNull();

    if (review !== null) {
      expect(strengthReviewSchema.safeParse(review).success, JSON.stringify(review)).toBe(true);
      expect(review.plannedSessionId, 'the record names its planned session').toBe(session.id);
      expect(review.template).toBe('A');
      expect(review.date).toBe(session.date);
      expect(review.reviewedAt, 'reviewedAt comes from the injected clock').toBe(FIXED_NOW);
      expect(review.lateByHours, 'lateByHours comes from the DR-87 noon anchor').toBe(1);
      expect(review.strengthFeel).toBe(4);
      expect(review.rpe).toBe(7);
      expect(review.energyBefore).toBe(4);
      expect(review.challenges).toEqual(['low_energy']);
      expect(review.painLabel).toBe('none');
      expect(review.painLevel).toBe('none');
      expect(review.note).toBe('composed');
      expect(review.exercises, 'the F03 exercises ride along').toHaveLength(TEMPLATE_A.length);
    }

    // A block without strengthFeel: refused with errors, or filled only while still schema-valid.
    const missing = composeStrengthReview({
      form: completedSessionForm('A', 45),
      session,
      after: afterSessionBlock({ rpe: 7, painLabel: 'none' }),
    });
    const refused = (missing.review ?? null) as StrengthReview | null;

    if (refused === null) {
      expect(
        Array.isArray(missing.errors) ? missing.errors.length : 0,
        'a refusal lists the issues that blocked it',
      ).toBeGreaterThan(0);
    } else {
      expect(
        strengthReviewSchema.safeParse(refused).success,
        'a builder that fills a default may only return a schema-valid record',
      ).toBe(true);
    }
  });
});

describe('AC-F04-2 — a rejected save is said out loud, keeps the draft and loses nothing', () => {
  it('keeps the draft, writes no record, echoes nothing, logs nothing and calls no network', async () => {
    const tripwires = installTripwires();
    const session = strengthSessionToday('A');
    const harness = createF04Harness({
      plans: [makePlan([session])],
      drafts: [draftForSession(session)],
    });
    const { container } = renderStrengthScreen(harness.services, session);

    await waitForStrengthScreen(container);
    answerAfterSession(container, {
      strengthFeel: 4,
      rpe: 7,
      painLabel: 'none',
      note: 'kept',
    });

    harness.failNext('saveStrengthReview', new Error('synthetic quota failure'));
    clickSave(container);

    await waitFor(() => {
      if (harness.savedReviews.length === 0 && liveMessages(container).length === 0) {
        throw new Error(
          `no honest line after a failed save; text: ${JSON.stringify(visibleText(container))}`,
        );
      }
    });

    expect(harness.savedReviews, 'a refused save writes no record').toHaveLength(0);
    expect(harness.deletedDraftIds, 'a refused save never deletes the draft').toEqual([]);
    expect(harness.calls, 'no delete is issued through the store').not.toContain('deleteDraft');
    expect(harness.rows.drafts.length, 'the draft survives').toBeGreaterThanOrEqual(1);
    expect(
      harness.rows.drafts.some((row) => row.targetKey === `strength:${session.id}`),
      'the session draft is still stored',
    ).toBe(true);
    expect(
      liveMessages(container).join(' '),
      'the storage error itself is never echoed',
    ).not.toContain('synthetic quota failure');

    expect(appConsoleCalls(tripwires.consoleCalls), 'nothing is logged').toEqual([]);
    expect(tripwires.networkCalls, 'nothing leaves the device').toEqual([]);

    tripwires.restore();
  });
});
