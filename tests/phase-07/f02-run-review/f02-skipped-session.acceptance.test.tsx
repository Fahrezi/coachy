/**
 * F02 — the skipped-session path (AC-F02-8; REQ-F02-5; Review §2.1 last line,
 * §5, DR-19).
 *
 * Contract under test: a session marked `skipped` saves with only
 * `completionReason` (plus the optional pain block and note), the quick fields
 * are **hidden** on that path, `feltStrength`/`rpe` are stored **null**, a
 * missing reason still blocks Save, and the record passes `runReviewSchema`.
 *
 * The store, the clock and the zone are injected (DR-86).
 */
/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest';
import { fireEvent, waitFor } from '@testing-library/react';
import { REVIEW_TRANSLATION_EN, runReviewSchema, type RunReview } from '@coach/shared';

import {
  chooseOption,
  chooseScaleValue,
  controlsNamed,
  ensureDetailsOpen,
  exactName,
  feltStrengthLabel,
  groupFor,
  isDisabled,
  optionOffered,
  renderScreen,
  saveButton,
  waitForQuickLayer,
} from './f02-dom';
import { createRecordingHarness, makePlan, runToday } from './f02-fixtures';

const FELT_LABELS = [1, 2, 3, 4, 5] as const;

/** Open the details layer and mark the session skipped. */
async function markSkipped(container: HTMLElement): Promise<void> {
  await ensureDetailsOpen(container);

  expect(
    optionOffered(container, REVIEW_TRANSLATION_EN.completionValues.skipped),
    'the skipped completion value must be offered',
  ).toBe(true);

  chooseOption(container, REVIEW_TRANSLATION_EN.completionValues.skipped);
}

describe('AC-F02-8 — the skipped path hides the quick fields', () => {
  it('removes the felt-strength faces and the RPE row once the session is skipped', async () => {
    const recording = createRecordingHarness({ plans: [makePlan([runToday()])] });
    const { container } = renderScreen(recording.services, runToday());

    await waitForQuickLayer(container);
    expect(controlsNamed(container, exactName(feltStrengthLabel(3))).length).toBeGreaterThanOrEqual(
      1,
    );

    await markSkipped(container);

    await waitFor(() => {
      expect(
        controlsNamed(container, exactName(feltStrengthLabel(3))).length,
        'the quick faces must be hidden on the skipped path',
      ).toBe(0);
    });

    for (const value of FELT_LABELS) {
      expect(
        controlsNamed(container, exactName(feltStrengthLabel(value))).length,
        `felt face ${String(value)} must be hidden`,
      ).toBe(0);
    }

    // No RPE row either: no control carries an RPE descriptor any more.
    expect(
      controlsNamed(container, new RegExp(REVIEW_TRANSLATION_EN.rpeDescriptors.maximal, 'i')),
    ).toHaveLength(0);
  });
});

describe('AC-F02-8 — the skipped save carries a reason and null ratings', () => {
  it('saves with completionReason only, feltStrength/rpe null, and a schema-valid record', async () => {
    const recording = createRecordingHarness({ plans: [makePlan([runToday()])] });
    const { container } = renderScreen(recording.services, runToday());

    await waitForQuickLayer(container);
    await markSkipped(container);

    chooseOption(container, REVIEW_TRANSLATION_EN.completionReasons.time);

    await waitFor(() => {
      expect(isDisabled(saveButton(container)), 'a reason is enough to save').toBe(false);
    });

    fireEvent.click(saveButton(container));

    await waitFor(() => {
      expect(recording.savedReviews).toHaveLength(1);
    });

    const review = recording.savedReviews[0] as RunReview;
    expect(review.completion).toBe('skipped');
    expect(review.completionReason).toBe('time');
    expect(review.feltStrength, 'DR-19: a skipped review stores null').toBeNull();
    expect(review.rpe, 'DR-19: a skipped review stores null').toBeNull();
    expect(review.painLabel).toBe('none');
    expect(review.pain).toEqual([]);
    expect(runReviewSchema.safeParse(review).success, JSON.stringify(review)).toBe(true);
  });
});

describe('AC-F02-8 — a skipped session without a reason cannot save', () => {
  it('keeps Save disabled and writes nothing until a reason is chosen', async () => {
    const recording = createRecordingHarness({ plans: [makePlan([runToday()])] });
    const { container } = renderScreen(recording.services, runToday());

    await waitForQuickLayer(container);
    await markSkipped(container);

    await waitFor(() => {
      expect(
        isDisabled(saveButton(container)),
        'completionReason is required when the completion is not as_planned',
      ).toBe(true);
    });

    fireEvent.click(saveButton(container));
    await Promise.resolve();

    expect(recording.rows.runReviews, 'no record may be written').toHaveLength(0);
    expect(recording.savedReviews).toHaveLength(0);

    chooseOption(container, REVIEW_TRANSLATION_EN.completionReasons.sick);
    await waitFor(() => {
      expect(isDisabled(saveButton(container))).toBe(false);
    });
  });
});

describe('AC-F02-8 / REQ-F02-5 — the optional pain block on the skipped path', () => {
  it('accepts a pain entry, still stores null ratings and derives the level', async () => {
    const recording = createRecordingHarness({ plans: [makePlan([runToday()])] });
    const { container } = renderScreen(recording.services, runToday());

    await waitForQuickLayer(container);
    await markSkipped(container);

    chooseOption(container, REVIEW_TRANSLATION_EN.completionReasons.time);

    // The pain block is offered on this path (Review §2.1: "pain, if the reason is pain").
    // Its label chips are scoped to the "Any pain?" group, because the reason list is open on
    // this path and also carries a "Pain" option.
    const painSection = groupFor(container, /any pain/i);
    expect(painSection, 'the pain block must be labelled').not.toBeNull();
    chooseOption(painSection as HTMLElement, REVIEW_TRANSLATION_EN.painLabels.pain);

    await waitFor(() => {
      expect(
        optionOffered(container, REVIEW_TRANSLATION_EN.bodyAreas.calf),
        'an entry editor must open',
      ).toBe(true);
    });

    chooseOption(container, REVIEW_TRANSLATION_EN.bodyAreas.calf);
    chooseOption(container, REVIEW_TRANSLATION_EN.painSides.left);
    chooseScaleValue(container, /severity/i, 5);
    chooseOption(container, REVIEW_TRANSLATION_EN.painEffects.slowed);

    await waitFor(() => {
      expect(isDisabled(saveButton(container))).toBe(false);
    });

    fireEvent.click(saveButton(container));

    await waitFor(() => {
      expect(recording.savedReviews).toHaveLength(1);
    });

    const review = recording.savedReviews[0] as RunReview;
    expect(review.completion).toBe('skipped');
    expect(review.completionReason).toBe('time');
    expect(review.feltStrength).toBeNull();
    expect(review.rpe).toBeNull();
    expect(review.pain).toHaveLength(1);
    expect(review.painLevel).toBe('pain');
    expect(runReviewSchema.safeParse(review).success, JSON.stringify(review)).toBe(true);
  });
});
