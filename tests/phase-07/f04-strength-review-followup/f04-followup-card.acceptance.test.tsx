/**
 * F04 — the next-morning follow-up card (AC-F04-4; REQ-F04-4, REQ-F04-7; Review §3.4, §4; DR-84).
 *
 * Contract under test (`<FollowUpCard services? onSaved? />`):
 * - it renders **nothing** when nothing is due (no saved review, or a review that already has a
 *   live `NextDayFollowUp`) — the eligibility itself is the pure `deriveDueFollowUps` suite;
 * - when a follow-up is due it asks "How do your legs feel today?", offers `legSoreness` 0-3
 *   (labelled with the shared `REVIEW_TRANSLATION_EN.legSoreness` words) and the five optional
 *   area chips (`REVIEW_TRANSLATION_EN.nextDayAreas`), and its Save writes one schema-valid
 *   `NextDayFollowUp` (`strengthReviewId`, local `date`, `legSoreness`, optional `areas`);
 * - its dismiss writes **nothing** — no `saveFollowUp` call, no row, no review;
 * - it is mounted on Home **below** the pending card (adds no `h1`) and on `/reviews` (which
 *   keeps its one `h1`).
 *
 * The store, the clock (`FIXED_NOW` = local 13:00 on `2026-12-07`, so the follow-up's local date
 * is `2026-12-07`) and the zone are injected (DR-86). The review that owns the due follow-up was
 * written at local 13:00 on `2026-12-06`, so `FIXED_NOW` is inside its next-day .. 72 h window.
 * jsdom, not a browser (DR-85).
 */
/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest';
import { fireEvent, waitFor } from '@testing-library/react';

import { NEXT_DAY_AREAS, nextDayFollowUpSchema } from '@coach/shared';

import {
  FIXED_NOW,
  FOLLOW_UP_LOCAL_DATE,
  ULID_PATTERN,
  createF04Harness,
  followUpFor,
  makePlan,
  reviewForFollowUp,
  strengthSessionToday,
} from './f04-fixtures';
import {
  FOLLOW_UP_QUESTION_PATTERN,
  areaChipControl,
  chooseAreaChip,
  chooseSoreness,
  flushAsync,
  followUpDismissControl,
  followUpQuestionCopy,
  followUpSaveControl,
  interactiveElements,
  isPressed,
  linksIn,
  normaliseText,
  renderCards,
  renderFollowUpCard,
  renderReviewsPage,
  sorenessControl,
  visibleText,
  waitForFollowUpCard,
  waitForSavedFollowUp,
} from './f04-dom';

describe('AC-F04-4 — the card appears only when a follow-up is due', () => {
  it('renders nothing when nothing is due: no saved review, and a review whose follow-up already exists', async () => {
    const empty = createF04Harness();
    const first = renderFollowUpCard(empty.services);

    await waitFor(() => {
      expect(empty.calls, 'the card reads the saved strength reviews before it decides').toContain(
        'listStrengthReviews',
      );
    });
    await flushAsync();

    expect(visibleText(first.container), 'nothing due renders nothing').toBe('');
    expect(interactiveElements(first.container)).toHaveLength(0);

    const review = reviewForFollowUp();
    const answered = createF04Harness({
      strengthReviews: [review],
      followUps: [followUpFor(review.id)],
    });
    const second = renderFollowUpCard(answered.services);

    await waitFor(() => {
      expect(answered.calls).toEqual(
        expect.arrayContaining(['listStrengthReviews', 'listFollowUps']),
      );
    });
    await flushAsync();

    expect(visibleText(second.container), 'an already answered review renders nothing').toBe('');
    expect(interactiveElements(second.container)).toHaveLength(0);
  });
});

describe('AC-F04-4 — saving the follow-up writes one schema-valid NextDayFollowUp', () => {
  it('asks the fixed question, offers soreness 0-3 and the five area chips, and stores the answers with the local date', async () => {
    const review = reviewForFollowUp();
    const harness = createF04Harness({ strengthReviews: [review] });
    const { container } = renderFollowUpCard(harness.services);

    await waitForFollowUpCard(container);

    const copy = followUpQuestionCopy();

    expect(copy.length, 'the copy lives in REVIEW_UI_EN').toBeGreaterThan(0);
    expect(
      visibleText(container),
      'REQ-F04-4: the card asks "How do your legs feel today?"',
    ).toMatch(FOLLOW_UP_QUESTION_PATTERN);

    // All four soreness values, each labelled with its shared word.
    for (const value of [0, 1, 2, 3] as const) {
      expect(sorenessControl(container, value), `soreness ${String(value)}`).toBeTruthy();
    }

    // The five optional area chips, by their shared labels.
    for (const area of NEXT_DAY_AREAS) {
      expect(areaChipControl(container, area), `area chip ${area}`).toBeTruthy();
    }

    chooseSoreness(container, 2);
    await waitFor(() => {
      expect(
        isPressed(sorenessControl(container, 2)),
        'the chosen soreness is announced with aria-pressed, never colour-only',
      ).toBe(true);
    });

    chooseAreaChip(container, 'quads');
    chooseAreaChip(container, 'glutes');
    await waitFor(() => {
      expect(isPressed(areaChipControl(container, 'quads'))).toBe(true);
      expect(isPressed(areaChipControl(container, 'glutes'))).toBe(true);
    });

    fireEvent.click(followUpSaveControl(container));
    await waitForSavedFollowUp(harness);

    const saved = harness.savedFollowUps[0] as (typeof harness.savedFollowUps)[number];

    expect(
      nextDayFollowUpSchema.safeParse(saved).success,
      `the follow-up must satisfy nextDayFollowUpSchema: ${JSON.stringify(saved)}`,
    ).toBe(true);
    expect(saved.strengthReviewId, 'the review it answers').toBe(review.id);
    expect(saved.date, 'REQ-F04-4: the record stores the local follow-up date').toBe(
      FOLLOW_UP_LOCAL_DATE,
    );
    expect(saved.legSoreness, 'legSoreness 2').toBe(2);
    expect([...(saved.areas ?? [])].sort(), 'the chosen area chips').toEqual(['glutes', 'quads']);
    expect(ULID_PATTERN.test(saved.id), `the id ${saved.id} is a ULID`).toBe(true);
    expect(saved.schemaVersion).toBe(1);
    expect(saved.createdAt).toBe(FIXED_NOW);
    expect(saved.updatedAt).toBe(FIXED_NOW);
    expect(saved.deletedAt).toBeNull();
  });

  it('saves soreness 0 and 3 (both bounds) with no area chip chosen — the areas are optional', async () => {
    for (const value of [0, 3] as const) {
      const review = reviewForFollowUp();
      const harness = createF04Harness({ strengthReviews: [review] });
      const { container, unmount } = renderFollowUpCard(harness.services);

      await waitForFollowUpCard(container);

      chooseSoreness(container, value);
      fireEvent.click(followUpSaveControl(container));
      await waitForSavedFollowUp(harness);

      const saved = harness.savedFollowUps[0] as (typeof harness.savedFollowUps)[number];

      expect(saved.legSoreness, `soreness ${String(value)} is accepted`).toBe(value);
      expect(saved.areas ?? [], 'no area chip stays optional').toEqual([]);
      expect(nextDayFollowUpSchema.safeParse(saved).success, JSON.stringify(saved)).toBe(true);

      unmount();
    }
  });

  it('dismisses without writing anything', async () => {
    const review = reviewForFollowUp();
    const harness = createF04Harness({ strengthReviews: [review] });
    const { container } = renderFollowUpCard(harness.services);

    await waitForFollowUpCard(container);

    fireEvent.click(followUpDismissControl(container));
    await flushAsync();

    expect(harness.savedFollowUps, 'a dismiss writes no follow-up').toEqual([]);
    expect(harness.rows.followUps, 'nothing is stored').toEqual([]);
    expect(harness.calls, 'saveFollowUp is never called').not.toContain('saveFollowUp');
    expect(harness.savedReviews, 'a dismiss writes no review either').toEqual([]);
  });
});

describe('AC-F04-4 / DR-84 — the card is mounted on Home and on /reviews', () => {
  it('renders on Home below the pending card and adds no h1', async () => {
    const pending = strengthSessionToday('A');
    const review = reviewForFollowUp();
    const harness = createF04Harness({
      plans: [makePlan([pending])],
      strengthReviews: [review],
    });
    const { container } = renderCards(harness.services);

    await waitFor(() => {
      const text = visibleText(container);

      if (!text.includes(pending.title) || !FOLLOW_UP_QUESTION_PATTERN.test(text)) {
        throw new Error(
          'expected the pending card and the follow-up card on Home, got ' + JSON.stringify(text),
        );
      }
    });

    const text = visibleText(container);

    expect(
      text.indexOf(pending.title),
      'REQ-F04-4: the follow-up card sits below the pending card',
    ).toBeLessThan(text.toLowerCase().search(FOLLOW_UP_QUESTION_PATTERN));
    expect(container.querySelectorAll('h1'), 'REQ-F04-7: Home adds no h1').toHaveLength(0);
    expect(
      linksIn(container),
      'the pending card still links the strength session into /reviews',
    ).toContain(`/reviews?strength=${pending.id}`);
  });

  it('renders on /reviews and keeps the page’s one h1', async () => {
    const pending = strengthSessionToday('A');
    const review = reviewForFollowUp();
    const harness = createF04Harness({
      plans: [makePlan([pending])],
      strengthReviews: [review],
    });
    const { container } = renderReviewsPage(harness.services, '/reviews');

    await waitFor(() => {
      const text = visibleText(container);

      if (!FOLLOW_UP_QUESTION_PATTERN.test(text)) {
        throw new Error(`expected the follow-up card on /reviews, got ${JSON.stringify(text)}`);
      }
    });

    const headings = [...container.querySelectorAll('h1')].map((element) =>
      normaliseText(element.textContent ?? ''),
    );

    expect(headings, 'REQ-F04-7: /reviews keeps its one h1').toEqual(['Reviews']);
  });
});
