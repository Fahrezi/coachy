/**
 * F02 — the quick layer of the run review (AC-F02-1, AC-F02-2; REQ-F02-1,
 * REQ-F02-2, Review §4).
 *
 * Contract under test:
 * - the first screen asks only for `feltStrength` (five faces, labels from
 *   `REVIEW_TRANSLATION_EN`) and `rpe` (ten buttons, each showing its number and
 *   its descriptor), with a **Save** button;
 * - both required fields start **empty** — no preselected value, no anchoring
 *   (Review §1.6);
 * - **Save** is disabled until both are set, and a disabled Save writes nothing;
 * - the quick path is completable in **≤ 6 taps**: one rating, one RPE, one Save,
 *   plus the two taps that reached the screen (DR-85 counts interactions, not
 *   scripted seconds; the count is pinned in the test name).
 *
 * The store, the clock and the zone are injected (DR-86), so no IndexedDB and no
 * wall clock are involved.
 */
/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest';
import { fireEvent, waitFor } from '@testing-library/react';
import { REVIEW_TRANSLATION_EN, runReviewSchema } from '@coach/shared';

import { createHarness, makePlan, runToday } from './f02-fixtures';
import {
  addDetailsButton,
  createInteractionCounter,
  feltStrengthButton,
  feltStrengthLabel,
  isDisabled,
  isPressed,
  renderScreen,
  rpeButton,
  rpeButtons,
  rpeDescriptorLabel,
  saveButton,
  visibleText,
  waitForQuickLayer,
} from './f02-dom';

const FELT_VALUES = [1, 2, 3, 4, 5] as const;
const RPE_VALUES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

/** A store seeded with the plan that holds the "today" session being reviewed. */
function harness(): ReturnType<typeof createHarness> {
  return createHarness({ plans: [makePlan([runToday()])] });
}

describe('AC-F02-1 — the quick path is 3 interactions / 5 taps including the 2 to reach the screen', () => {
  it('saves in 5 taps total (rating + RPE + Save, plus 2 to reach the screen) — <= 6 (REQ-F02-1)', async () => {
    const { store, services } = harness();
    const { container } = renderScreen(services, runToday());

    await waitForQuickLayer(container);

    const counter = createInteractionCounter();
    // The two taps that reach the screen: the Home pending card link and the row
    // that opens `/reviews?review=<plannedSessionId>` (DR-84). They are counted
    // here because the flow is three taps once the screen is open.
    counter.note('Home: "Review: Synthetic easy run" card link');
    counter.note('reviews list: open this session');

    counter.tap(feltStrengthButton(container, 4));
    counter.tap(rpeButton(container, 7));
    expect(isDisabled(saveButton(container)), 'Save enabled once both are set').toBe(false);
    counter.tap(saveButton(container));

    await waitFor(() => {
      expect(store.rows.runReviews).toHaveLength(1);
    });

    expect(counter.total(), counter.events.join(' -> ')).toBe(5);
    expect(counter.total()).toBeLessThanOrEqual(6);

    const review = store.rows.runReviews[0];
    expect(review?.feltStrength).toBe(4);
    expect(review?.rpe).toBe(7);
    expect(runReviewSchema.safeParse(review).success, JSON.stringify(review)).toBe(true);
  });
});

describe('AC-F02-2 — both required fields start empty (no anchoring)', () => {
  it('renders five felt faces and ten RPE buttons all unselected, with Save disabled', async () => {
    const { services } = harness();
    const { container } = renderScreen(services, runToday());

    await waitForQuickLayer(container);

    for (const value of FELT_VALUES) {
      const button = feltStrengthButton(container, value);
      expect(isPressed(button), `feltStrength ${String(value)} must start unselected`).toBe(false);
    }

    for (const value of RPE_VALUES) {
      const button = rpeButton(container, value);
      expect(isPressed(button), `rpe ${String(value)} must start unselected`).toBe(false);
    }

    expect(isDisabled(saveButton(container)), 'Save is disabled on an empty form').toBe(true);
    expect(addDetailsButton(container), 'the "Add details" path is offered').not.toBeNull();
  });

  it('enables Save only when both are set, in either order', async () => {
    const first = harness();
    const firstTree = renderScreen(first.services, runToday());
    await waitForQuickLayer(firstTree.container);

    fireEvent.click(feltStrengthButton(firstTree.container, 3));
    await waitFor(() => {
      expect(isDisabled(saveButton(firstTree.container)), 'rating alone').toBe(true);
    });

    fireEvent.click(rpeButton(firstTree.container, 6));
    await waitFor(() => {
      expect(isDisabled(saveButton(firstTree.container)), 'both set').toBe(false);
    });

    const second = harness();
    const secondTree = renderScreen(second.services, runToday());
    await waitForQuickLayer(secondTree.container);

    fireEvent.click(rpeButton(secondTree.container, 6));
    await waitFor(() => {
      expect(isDisabled(saveButton(secondTree.container)), 'RPE alone').toBe(true);
    });

    fireEvent.click(feltStrengthButton(secondTree.container, 3));
    await waitFor(() => {
      expect(isDisabled(saveButton(secondTree.container)), 'both set (reverse order)').toBe(false);
    });
  });

  it('writes nothing while Save is disabled', async () => {
    const { store, services } = harness();
    const { container } = renderScreen(services, runToday());

    await waitForQuickLayer(container);

    fireEvent.click(feltStrengthButton(container, 5));
    await waitFor(() => {
      expect(isDisabled(saveButton(container)), 'still missing the RPE').toBe(true);
    });

    // A browser never fires the click of a disabled control; jsdom still delivers
    // it, so the write is what is asserted: a disabled Save must never save.
    fireEvent.click(saveButton(container));
    await Promise.resolve();

    expect(store.rows.runReviews, 'no review may be written').toHaveLength(0);
    expect(store.calls).not.toContain('saveRunReview');
  });
});

describe('REQ-F02-1 — the faces and the RPE row carry their translated meaning', () => {
  it('shows the five felt-strength labels and all ten RPE numbers with descriptors', async () => {
    const { services } = harness();
    const { container } = renderScreen(services, runToday());

    await waitForQuickLayer(container);

    for (const value of FELT_VALUES) {
      const button = feltStrengthButton(container, value);
      expect(visibleText(button)).toContain(feltStrengthLabel(value));
    }

    const rpe = rpeButtons(container);
    expect(rpe).toHaveLength(10);

    for (const value of RPE_VALUES) {
      const name = visibleText(rpeButton(container, value));
      expect(name, `RPE ${String(value)} must show its number`).toContain(String(value));
      expect(name.toLowerCase(), `RPE ${String(value)} must show its descriptor`).toContain(
        rpeDescriptorLabel(value).toLowerCase(),
      );
    }

    // The descriptors are words in the sentence, never a colour gradient (Review §4).
    const text = visibleText(container).toLowerCase();
    for (const descriptor of new Set(
      Object.values(REVIEW_TRANSLATION_EN.rpeDescriptors).map((value) => value.toLowerCase()),
    )) {
      expect(text, `the descriptor "${descriptor}" must be visible text`).toContain(descriptor);
    }
  });

  it('saves at both boundaries: RPE 1 and RPE 10, felt strength 1 and 5', async () => {
    const cases: readonly [1 | 5, 1 | 10][] = [
      [1, 1],
      [5, 10],
    ];

    for (const [feltStrength, rpe] of cases) {
      const { store, services } = harness();
      const { container, unmount } = renderScreen(services, runToday());

      await waitForQuickLayer(container);

      fireEvent.click(feltStrengthButton(container, feltStrength));
      fireEvent.click(rpeButton(container, rpe));
      await waitFor(() => {
        expect(isDisabled(saveButton(container)), `${String(feltStrength)}/${String(rpe)}`).toBe(
          false,
        );
      });
      fireEvent.click(saveButton(container));

      await waitFor(() => {
        expect(store.rows.runReviews).toHaveLength(1);
      });

      const review = store.rows.runReviews[0];
      expect(review?.feltStrength).toBe(feltStrength);
      expect(review?.rpe).toBe(rpe);
      expect(runReviewSchema.safeParse(review).success, JSON.stringify(review)).toBe(true);

      unmount();
    }
  });
});
