/**
 * F01 — the Home "Review: <session title>" card and its pending badge
 * (AC-F01-6, AC-F01-7, AC-F01-8; REQ-F01-6, REQ-F01-7, REQ-F01-8; DR-84, DR-87).
 *
 * Contract under test:
 * - one card per pending session, reading `Review: <session title>`, linking into
 *   `/reviews?review=<id>` (run) or `/reviews?strength=<id>` (strength) — in-page
 *   selection, no new route (DR-84);
 * - the pending badge's accessible name reports the count, and a late session
 *   carries a **text** label as well, so no state is conveyed by colour alone;
 * - an empty pending list renders nothing but the honest "No reviews pending"
 *   line; the card copy and every label come from the translation files
 *   (REQ-F01-7), the session title is rendered as text (REQ-F01-8), tap targets are
 *   at least 44 px and the card stays fluid at 375 px;
 * - rendering makes no network call and logs nothing (offline/privacy invariants).
 *
 * The store, the clock and the zone are injected (DR-86), so no IndexedDB, no
 * Worker and no wall clock are involved.
 */
/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest';
import { waitFor } from '@testing-library/react';

import { REVIEW_UI_EN } from '../../../apps/web/src/reviews/translation';
import { derivePendingReviews } from '../../../apps/web/src/reviews/pending';
import {
  FIXED_NOW,
  FIXED_TIME_ZONE,
  RUN_TODAY_ID,
  SECOND_TODAY_ID,
  STRENGTH_YESTERDAY_ID,
  XSS_TITLE,
  createHarness,
  flattenStrings,
  makePlan,
  makeRunReview,
  makeSession,
  makeStrengthSession,
  matchesTranslationValue,
  reviewedSession,
  runToday,
  strengthYesterday,
} from './f01-fixtures';
import {
  appConsoleCalls,
  elementsNamingCount,
  fixedWidthViolations,
  installTripwires,
  linkHrefs,
  linkTo,
  renderCards,
  tapTargets,
  textSegments,
  visibleText,
} from './f01-dom';

/** Wait until the card has finished its first read from the injected store. */
async function settle(container: HTMLElement, expected: string): Promise<string> {
  await waitFor(() => {
    const text = visibleText(container);
    if (!text.includes(expected)) {
      throw new Error(
        `expected ${JSON.stringify(expected)} in card text, got ${JSON.stringify(text)}`,
      );
    }

    return text;
  });

  return visibleText(container);
}

describe('AC-F01-6 — one card per pending session, with a link into /reviews', () => {
  it('reads "Review: <session title>" and links a run session to ?review=<id>', async () => {
    const { services } = createHarness({ plans: [makePlan([runToday()])] });
    const { container } = renderCards(services);

    const text = await settle(container, 'Synthetic easy run');
    expect(text).toMatch(/Review:\s*Synthetic easy run/);
    linkTo(container, `/reviews?review=${RUN_TODAY_ID}`);
  });

  it('links a strength session to ?strength=<id> and shows no run link', async () => {
    const { services } = createHarness({ plans: [makePlan([strengthYesterday()])] });
    const { container } = renderCards(services);

    await settle(container, 'Synthetic strength session');
    linkTo(container, `/reviews?strength=${STRENGTH_YESTERDAY_ID}`);
    expect(linkHrefs(container).some((href) => href.includes('?review='))).toBe(false);
  });

  it('reports the pending count in the badge accessible name', async () => {
    const { services, rows } = createHarness({
      plans: [makePlan([runToday(), strengthYesterday()])],
    });
    const { container } = renderCards(services);

    await settle(container, 'Synthetic easy run');
    expect(linkHrefs(container)).toHaveLength(2);

    const expectedCount = derivePendingReviews({
      sessions: [runToday(), strengthYesterday()],
      runReviews: rows.runReviews,
      strengthReviews: rows.strengthReviews,
      now: FIXED_NOW,
      timeZone: FIXED_TIME_ZONE,
    }).length;

    expect(expectedCount).toBe(2);
    expect(
      elementsNamingCount(container, expectedCount).length,
      `no element exposed the pending count ${String(expectedCount)}: ` +
        JSON.stringify(textSegments(container)),
    ).toBeGreaterThanOrEqual(1);
  });

  it('marks a late review with a text label, never with colour alone', async () => {
    const late = createHarness({ plans: [makePlan([strengthYesterday()])] });
    const lateTree = renderCards(late.services);
    await settle(lateTree.container, 'Synthetic strength session');
    expect(visibleText(lateTree.container), 'a late session must say so in words').toMatch(
      /\blate\b/i,
    );

    const onTime = createHarness({ plans: [makePlan([runToday()])] });
    const onTimeTree = renderCards(onTime.services);
    await settle(onTimeTree.container, 'Synthetic easy run');
    expect(visibleText(onTimeTree.container)).not.toMatch(/\blate\b/i);
  });

  it('renders nothing but the honest empty line when no review is pending', async () => {
    const empty = createHarness();
    const { container } = renderCards(empty.services);

    const text = await settle(container, 'pending');
    expect(text).toMatch(/no reviews pending/i);
    expect(text).not.toMatch(/Review:\s*\S/);
    expect(linkHrefs(container)).toEqual([]);
    expect(textSegments(container).some((segment) => segment.length > 0)).toBe(true);
  });

  it('hides a reviewed session and keeps an unreviewed one in the same plan', async () => {
    const reviewed = reviewedSession();
    const kept = makeSession({
      id: SECOND_TODAY_ID,
      date: '2026-12-07',
      title: 'Synthetic tempo run',
    });
    const { services } = createHarness({
      plans: [makePlan([reviewed, kept])],
      runReviews: [makeRunReview({ plannedSessionId: reviewed.id })],
    });
    const { container } = renderCards(services);

    await settle(container, 'Synthetic tempo run');
    expect(linkHrefs(container)).toEqual([`/reviews?review=${SECOND_TODAY_ID}`]);
  });
});

describe('AC-F01-6 — 375 px, 44 px and no colour-only state', () => {
  it('gives every interactive element 44 px and keeps the card fluid', async () => {
    const { services } = createHarness({ plans: [makePlan([runToday(), strengthYesterday()])] });
    const { container } = renderCards(services);
    await settle(container, 'Synthetic easy run');

    const targets = tapTargets(container);
    expect(targets.length).toBeGreaterThanOrEqual(2);
    for (const target of targets) {
      expect(
        target.heightPx,
        `tap target too small (${String(target.heightPx)}px): ${target.label} [${String(
          target.className,
        )}]`,
      ).toBeGreaterThanOrEqual(44);
    }

    // 375 px must work from fluid classes, not from a width that cannot shrink.
    expect(fixedWidthViolations(container.innerHTML)).toEqual([]);
  });
});

describe('AC-F01-7 — every label comes from the translation files', () => {
  it('renders only translation text, the session title and its count', async () => {
    const session = makeStrengthSession({ id: STRENGTH_YESTERDAY_ID, date: '2026-12-06' });
    const { services } = createHarness({ plans: [makePlan([session])] });
    const { container } = renderCards(services);
    await settle(container, session.title);

    const translations = flattenStrings(REVIEW_UI_EN);
    expect(translations.length, 'REVIEW_UI_EN must carry the screen copy').toBeGreaterThan(0);
    expect(
      translations.some((value) => value.trim().startsWith('Review')),
      `REVIEW_UI_EN must own the "Review:" card copy, got ${JSON.stringify(translations)}`,
    ).toBe(true);

    const unexplained = textSegments(container).filter((segment) => {
      if (segment.includes(session.title)) {
        return false;
      }
      if (/^[\d\s.,:/+-]+$/.test(segment)) {
        return false;
      }

      return !translations.some((value) => matchesTranslationValue(segment, value));
    });

    expect(unexplained, `text with no translation source: ${JSON.stringify(unexplained)}`).toEqual(
      [],
    );
  });
});

describe('AC-F01-8 — untrusted text and privacy', () => {
  it('renders a script payload in a session title as text, not as markup', async () => {
    const hostile = makeSession({
      id: RUN_TODAY_ID,
      date: '2026-12-07',
      title: XSS_TITLE,
    });
    const { services } = createHarness({ plans: [makePlan([hostile])] });
    const { container } = renderCards(services);
    await settle(container, XSS_TITLE);

    expect(container.querySelector('script')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
    // No part of the payload became a live element or an event-handler attribute.
    expect(container.querySelector('[onerror], [onload], iframe, object, embed')).toBeNull();
    expect(visibleText(container)).toContain(XSS_TITLE);
  });

  it('opens no network connection and logs no review content while rendering', async () => {
    const tripwires = installTripwires();
    const { services } = createHarness({
      plans: [makePlan([runToday(), strengthYesterday()])],
      runReviews: [makeRunReview({ plannedSessionId: reviewedSession().id })],
    });
    const { container } = renderCards(services);
    await settle(container, 'Synthetic easy run');

    tripwires.restore();
    expect(tripwires.networkCalls).toEqual([]);
    expect(appConsoleCalls(tripwires.consoleCalls)).toEqual([]);
  });
});
