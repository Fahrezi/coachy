/**
 * F04 — the stale `/reviews` intro copy is fixed here (AC-F04-9; DR-92 A `D-07-F03-1`,
 * `B-07-10`; DR-92 B `B-07-11`; REQ-F04-7).
 *
 * Contract under test:
 * - `/reviews` renders **no** claim that strength is unshipped (no `later phase` in the page's
 *   main text), keeps exactly one `h1` ("Reviews"), `REVIEW_UI_EN.reviewsPage.intro` and the
 *   pending list with its strength link;
 * - `REVIEW_UI_EN.reviewsPage.strengthPending` and its sentence are **gone** (the single named
 *   exception to DR-89 C "no existing key removed"), while `intro`, `pendingHeading` and
 *   `unknownReview` keep their exact values and the new follow-up copy lives in the same chrome
 *   file (additive, no second chrome file);
 * - the old weak F02 pin (`:215`, `textContent` `not.toContain('strength=<id>')`) is replaced by
 *   a **positive `href` assertion**: the pending list links a run session to
 *   `/reviews?review=<id>` and a strength session to `/reviews?strength=<id>` (`B-07-11`).
 *
 * The `/plan`, `/settings`, `/` and not-found arms stay byte-identical and are not re-pinned
 * here (DR-92 A: they belong to the dev-owned `apps/web/src/routes/pages.test.tsx`). jsdom, not
 * a browser (DR-85).
 */
/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest';
import { waitFor } from '@testing-library/react';

import { REVIEW_UI_EN } from '../../../apps/web/src/reviews/translation';
import {
  createF04Harness,
  flattenStrings,
  makePlan,
  runToday,
  strengthSessionToday,
} from './f04-fixtures';
import {
  escapeRegExp,
  linksIn,
  normaliseText,
  renderReviewsPage,
  visibleText,
  waitForText,
} from './f04-dom';

describe('AC-F04-9 / DR-92 A — /reviews no longer claims strength is unshipped', () => {
  it('renders no "later phase" claim, keeps one h1, the intro and the pending list', async () => {
    const session = strengthSessionToday('A');
    const harness = createF04Harness({ plans: [makePlan([session])] });
    const { container } = renderReviewsPage(harness.services, '/reviews');

    await waitForText(
      container,
      new RegExp(escapeRegExp(REVIEW_UI_EN.reviewsPage.pendingHeading), 'i'),
    );

    const headings = [...container.querySelectorAll('h1')].map((element) =>
      normaliseText(element.textContent ?? ''),
    );

    expect(headings, 'AC-F04-9: /reviews keeps exactly one h1').toEqual(['Reviews']);

    const text = visibleText(container);

    expect(text, 'reviewsPage.intro is still rendered').toContain(REVIEW_UI_EN.reviewsPage.intro);
    expect(text, 'the pending list heading is still rendered').toContain(
      REVIEW_UI_EN.reviewsPage.pendingHeading,
    );
    expect(
      text,
      'DR-92 A: /reviews must not claim the strength flow arrives in a later phase',
    ).not.toMatch(/later phase/i);
    expect(text, 'DR-92 A: the stale "Strength reviews arrive" sentence is gone').not.toMatch(
      /strength reviews? (?:arrive|are coming)/i,
    );
    expect(
      linksIn(container),
      'the pending list still links the pending strength session into its screen',
    ).toContain(`/reviews?strength=${session.id}`);

    // The copy that stays is unchanged (DR-92 A: intro / pendingHeading / unknownReview untouched).
    expect(REVIEW_UI_EN.reviewsPage.intro).toBe(
      'Your run reviews stay on this device. Nothing is uploaded.',
    );
    expect(REVIEW_UI_EN.reviewsPage.pendingHeading).toBe('Pending reviews');
    expect(REVIEW_UI_EN.reviewsPage.unknownReview).toBe(
      'That review is not available. Open one from the list.',
    );
  });

  it('links a pending run session to ?review= and a pending strength session to ?strength= (positive href arms, B-07-11)', async () => {
    const run = runToday();
    const strength = strengthSessionToday('A');
    const harness = createF04Harness({ plans: [makePlan([run, strength])] });
    const { container } = renderReviewsPage(harness.services, '/reviews');

    await waitFor(() => {
      const hrefs = linksIn(container);

      if (
        !hrefs.includes(`/reviews?review=${run.id}`) ||
        !hrefs.includes(`/reviews?strength=${strength.id}`)
      ) {
        throw new Error(`expected both review links in href, got ${JSON.stringify(hrefs)}`);
      }
    });

    const hrefs = linksIn(container);

    expect(hrefs, 'B-07-11: a positive href assertion for the run review link').toContain(
      `/reviews?review=${run.id}`,
    );
    expect(hrefs, 'B-07-11: a positive href assertion for the strength session link').toContain(
      `/reviews?strength=${strength.id}`,
    );
    expect(
      visibleText(container),
      'the query string lives in href, never as visible text',
    ).not.toContain('strength=');
  });
});

describe('AC-F04-9 / DR-89 C — the chrome file loses strengthPending and keeps the rest', () => {
  it('drops reviewsPage.strengthPending while intro, pendingHeading and unknownReview stay strings', () => {
    const reviewsPage = REVIEW_UI_EN.reviewsPage as unknown as Record<string, unknown>;

    expect(
      'strengthPending' in reviewsPage,
      'DR-92 A: reviewsPage.strengthPending is removed from REVIEW_UI_EN',
    ).toBe(false);
    expect(
      Object.keys(reviewsPage),
      'the removed key is not replaced by a second stale key',
    ).not.toContain('strengthPending');

    for (const key of ['intro', 'pendingHeading', 'unknownReview']) {
      expect(typeof reviewsPage[key], `reviewsPage.${key} is still a string`).toBe('string');
      expect(String(reviewsPage[key]).length, `reviewsPage.${key} is not empty`).toBeGreaterThan(0);
    }

    const values = flattenStrings(REVIEW_UI_EN);

    expect(
      values.some((value) => /later phase/i.test(value)),
      'no chrome value may claim a feature arrives in a later phase',
    ).toBe(false);
    expect(
      values.some((value) => /strength reviews arrive/i.test(value)),
      'the stale strength placeholder value is gone',
    ).toBe(false);
    expect(
      values.some((value) => /how do your legs feel today\?/i.test(value)),
      'the follow-up card copy is added to the same chrome file (DR-89 C additive)',
    ).toBe(true);
  });
});
