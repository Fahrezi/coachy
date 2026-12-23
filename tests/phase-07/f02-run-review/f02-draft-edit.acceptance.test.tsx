/**
 * F02 — draft autosave, restore, save-cleanup and editing (AC-F02-7, AC-F02-9;
 * REQ-F02-6, REQ-F02-7; Review §4 "Draft autosave"/"Edit", DR-86).
 *
 * Contract under test:
 * - every change persists a draft through the F01 store, one row per `targetKey`
 *   (`run:<plannedSessionId>`), validated by the web-local draft schema;
 * - the draft is restored after a **full unmount/remount**;
 * - saving the review **deletes** its draft row;
 * - a store rejection surfaces one honest message, keeps the draft and leaves the
 *   form usable (no crash, no log);
 * - an existing review opens **prefilled**, saving keeps its `id` and `createdAt`,
 *   advances `updatedAt` and recomputes `lateByHours` from the DR-87 anchor.
 *
 * Everything is injected: the store, the clock (`FIXED_NOW` = anchor + 1 h) and
 * the zone. No network, no IndexedDB, no wall clock.
 */
/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest';
import { fireEvent, waitFor } from '@testing-library/react';
import { runReviewSchema } from '@coach/shared';

import { parseReviewDraft } from '../../../apps/web/src/reviews/draft';
import {
  FIXED_NOW,
  RUN_TODAY_ID,
  createRecordingHarness,
  makePlan,
  makeRunReview,
  runToday,
} from './f02-fixtures';
import {
  appConsoleCalls,
  feltStrengthButton,
  installTripwires,
  isDisabled,
  isPressed,
  renderScreen,
  rpeButton,
  saveButton,
  visibleText,
  waitForQuickLayer,
} from './f02-dom';

/** A recording store seeded with the plan holding the "today" session. */
function harness(seed: Parameters<typeof createRecordingHarness>[0] = {}) {
  return createRecordingHarness({ plans: [makePlan([runToday()])], ...(seed ?? {}) });
}

describe('AC-F02-7 — draft autosave and restore', () => {
  it('persists a schema-valid draft per target and restores it after a full remount', async () => {
    const recording = harness();
    const first = renderScreen(recording.services, runToday());

    await waitForQuickLayer(first.container);

    fireEvent.click(feltStrengthButton(first.container, 4));
    fireEvent.click(rpeButton(first.container, 8));

    await waitFor(() => {
      expect(recording.savedDrafts.length, 'every change autosaves').toBeGreaterThanOrEqual(1);
    });

    const draft = recording.savedDrafts[recording.savedDrafts.length - 1];
    expect(draft?.targetKey, 'one draft per planned session (DR-86)').toBe(`run:${RUN_TODAY_ID}`);
    expect(draft?.kind).toBe('run');
    expect(parseReviewDraft(draft), `the draft must satisfy the F01 draft schema`).not.toBeNull();
    expect(draft?.form.feltStrength).toBe(4);
    expect(draft?.form.rpe).toBe(8);

    // Closing the app: a full unmount, then a fresh mount from the same store.
    first.unmount();

    const second = renderScreen(recording.services, runToday());
    await waitForQuickLayer(second.container);

    await waitFor(() => {
      expect(
        isPressed(feltStrengthButton(second.container, 4)),
        'the restored rating must be selected',
      ).toBe(true);
    });

    expect(isPressed(rpeButton(second.container, 8)), 'the restored RPE').toBe(true);
    expect(isPressed(feltStrengthButton(second.container, 1)), 'nothing else was restored').toBe(
      false,
    );
    expect(isPressed(rpeButton(second.container, 10)), 'nothing else was restored').toBe(false);
  });

  it('keeps one draft row per targetKey across many changes', async () => {
    const recording = harness();
    const { container } = renderScreen(recording.services, runToday());

    await waitForQuickLayer(container);

    fireEvent.click(feltStrengthButton(container, 2));
    await waitFor(() => {
      expect(recording.savedDrafts.length).toBeGreaterThanOrEqual(1);
    });

    fireEvent.click(feltStrengthButton(container, 3));
    fireEvent.click(rpeButton(container, 5));

    await waitFor(() => {
      const latest = recording.savedDrafts[recording.savedDrafts.length - 1];
      expect(latest?.form.rpe, 'the last change is the one persisted').toBe(5);
    });

    const ids = new Set(recording.savedDrafts.map((draft) => draft.id));
    const keys = new Set(recording.savedDrafts.map((draft) => draft.targetKey));

    expect(recording.savedDrafts.length, 'more than one write happened').toBeGreaterThanOrEqual(3);
    expect(ids.size, `one draft row per target, ids ${[...ids].join(', ')}`).toBe(1);
    expect(keys.size, 'one target key').toBe(1);
    expect([...keys][0]).toBe(`run:${RUN_TODAY_ID}`);
  });
});

describe('AC-F02-7 — saving the review deletes its draft', () => {
  it('writes the review and removes the draft row it came from', async () => {
    const recording = harness();
    const { container } = renderScreen(recording.services, runToday());

    await waitForQuickLayer(container);

    fireEvent.click(feltStrengthButton(container, 3));
    fireEvent.click(rpeButton(container, 6));

    await waitFor(() => {
      expect(recording.savedDrafts.length).toBeGreaterThanOrEqual(1);
    });

    await waitFor(() => {
      expect(isDisabled(saveButton(container))).toBe(false);
    });

    fireEvent.click(saveButton(container));

    await waitFor(() => {
      expect(recording.savedReviews).toHaveLength(1);
    });

    const review = recording.savedReviews[0];
    expect(runReviewSchema.safeParse(review).success, JSON.stringify(review)).toBe(true);
    expect(recording.calls).toContain('deleteDraft');
    expect(recording.rows.drafts, 'the draft row is gone after a successful save').toHaveLength(0);
  });
});

describe('REQ-F02-6 — a store rejection is said out loud and loses nothing', () => {
  it('shows one honest message, keeps the draft and leaves the form usable', async () => {
    const tripwires = installTripwires();
    const recording = harness();
    const { container } = renderScreen(recording.services, runToday());

    await waitForQuickLayer(container);

    fireEvent.click(feltStrengthButton(container, 3));
    fireEvent.click(rpeButton(container, 6));

    await waitFor(() => {
      expect(isDisabled(saveButton(container))).toBe(false);
    });

    recording.failNext('saveRunReview', new Error('synthetic quota failure'));
    fireEvent.click(saveButton(container));

    await waitFor(() => {
      const messages = [
        ...container.querySelectorAll('[role="alert"], [role="status"], [aria-live]'),
      ]
        .map((element) => visibleText(element as HTMLElement))
        .filter((text) => text !== '');
      expect(messages.length, 'a visible error line is required').toBeGreaterThanOrEqual(1);
      // The storage error itself is never echoed to the owner.
      expect(messages.join(' ')).not.toContain('synthetic quota failure');
    });

    expect(recording.rows.runReviews, 'a refused save writes nothing').toHaveLength(0);
    expect(recording.rows.drafts, 'the draft survives a failed save').toHaveLength(1);
    expect(
      isPressed(feltStrengthButton(container, 3)),
      'the form keeps its values after the failure',
    ).toBe(true);
    expect(appConsoleCalls(tripwires.consoleCalls)).toEqual([]);
    expect(tripwires.networkCalls).toEqual([]);

    tripwires.restore();
  });
});

describe('AC-F02-9 — editing an existing review', () => {
  it('opens prefilled, keeps id/createdAt, advances updatedAt and recomputes lateByHours', async () => {
    const existing = makeRunReview({
      id: '01ARZ3NDEKTSV4RRFFQ69G5FC1',
      plannedSessionId: RUN_TODAY_ID,
      sessionDate: '2026-12-07',
      feltStrength: 2,
      rpe: 5,
      createdAt: '2026-12-06T05:00:00.000Z',
      updatedAt: '2026-12-06T05:00:00.000Z',
      reviewedAt: '2026-12-06T05:00:00.000Z',
      lateByHours: 0,
    });

    const recording = harness({ runReviews: [existing] });
    const { container } = renderScreen(recording.services, runToday());

    await waitForQuickLayer(container);

    await waitFor(() => {
      expect(
        isPressed(feltStrengthButton(container, 2)),
        'the stored rating must be prefilled (REQ-F02-7)',
      ).toBe(true);
    });
    expect(isPressed(rpeButton(container, 5)), 'the stored RPE must be prefilled').toBe(true);

    fireEvent.click(feltStrengthButton(container, 4));
    await waitFor(() => {
      expect(isPressed(feltStrengthButton(container, 4))).toBe(true);
    });
    fireEvent.click(saveButton(container));

    await waitFor(() => {
      expect(recording.savedReviews).toHaveLength(1);
    });

    const saved = recording.savedReviews[0];

    expect(saved?.id, 'the id is kept — an edit, not a second record').toBe(existing.id);
    expect(saved?.createdAt).toBe(existing.createdAt);
    expect(saved?.updatedAt, 'updatedAt comes from the injected clock').toBe(FIXED_NOW);
    expect(
      Date.parse(saved?.updatedAt ?? '') > Date.parse(existing.updatedAt),
      'updatedAt must advance',
    ).toBe(true);
    expect(saved?.reviewedAt).toBe(FIXED_NOW);
    expect(saved?.lateByHours, 'recomputed at the anchor, not copied').toBe(1);
    expect(saved?.feltStrength).toBe(4);
    expect(saved?.rpe).toBe(5);
    expect(runReviewSchema.safeParse(saved).success, JSON.stringify(saved)).toBe(true);
  });
});
