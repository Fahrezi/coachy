/**
 * F02 — the §4 card entry point on `/reviews` (REQ-F02-10, AC-F02-12; DR-84).
 *
 * Contract under test:
 * - `/reviews?review=<plannedSessionId>` opens **this** session's run review;
 * - `/reviews` with no query lists the pending reviews (title, date, `late` label)
 *   with a link into each one;
 * - a hidden or foreign id renders an honest error and **no form** — no review is
 *   invented;
 * - no new route and no nav entry are involved: the selection is the in-page query
 *   string (the source pins in `f02-source-pins.test.mjs` hold the byte-identical
 *   route table).
 *
 * Everything is injected (DR-86): the store, the clock at `FIXED_NOW` (1 h past the
 * noon anchor of the 2026-12-07 session) and the `Asia/Jakarta` zone.
 */
/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest';
import { waitFor } from '@testing-library/react';

import {
  addDetailsButton,
  controlsNamed,
  exactName,
  feltStrengthLabel,
  interactiveElements,
  linksIn,
  renderReviewsPage,
  saveButton,
  visibleText,
  waitForQuickLayer,
} from './f02-dom';
import { RUN_TODAY_ID, createHarness, makePlan, makeSession, runToday } from './f02-fixtures';

/** An id that is a valid ULID but belongs to no session (a foreign id). */
const FOREIGN_ID = '01ARZ3NDEKTSV4RRFFQ69G5FZZ';

/** An honest error line, or a diagnostic of what the page rendered instead. */
function expectHonestError(container: HTMLElement): void {
  const text = visibleText(container);
  const messages = [...container.querySelectorAll('[role="alert"], [role="status"], [aria-live]')]
    .map((element) => visibleText(element as HTMLElement))
    .filter((value) => value !== '');

  expect(
    /not found|unknown|no such|no review|not available|unavailable|expired|no longer|outside|past/i.test(
      `${messages.join(' ')} ${text}`,
    ),
    `expected an honest error line, got ${JSON.stringify(text)}`,
  ).toBe(true);
}

/**
 * The page must render no review form: the faces, the Save button and the
 * "Add details" control all belong to the form and must be absent.
 */
function expectNoForm(container: HTMLElement): void {
  for (const label of [feltStrengthLabel(1), feltStrengthLabel(3), feltStrengthLabel(5)]) {
    expect(
      controlsNamed(container, exactName(label)).length,
      `no felt-strength control ("${label}") may render`,
    ).toBe(0);
  }

  expect(container.querySelector('form'), 'no form element may render').toBeNull();
  expect(
    interactiveElements(container).some((element) => /^save$/i.test(visibleText(element))),
    'no Save button may render',
  ).toBe(false);
  expect(
    controlsNamed(container, /add details/i).length,
    'no "Add details" control may render',
  ).toBe(0);
}

describe('REQ-F02-10 — /reviews?review=<id> opens this session review', () => {
  it('renders the run review flow for the session named in the query string', async () => {
    const { services } = createHarness({ plans: [makePlan([runToday()])] });
    const { container } = renderReviewsPage(services, `/reviews?review=${RUN_TODAY_ID}`);

    await waitForQuickLayer(container);

    expect(
      controlsNamed(container, exactName(feltStrengthLabel(3))).length,
      'the quick layer must render',
    ).toBeGreaterThanOrEqual(1);
    expect(addDetailsButton(container)).not.toBeNull();
    expect(saveButton(container)).not.toBeNull();
    expect(visibleText(container)).toContain('Synthetic easy run');
  });
});

describe('REQ-F02-10 — the pending list with no query', () => {
  it('lists the pending sessions with their title, date and a link, marking the late one', async () => {
    const lateSession = makeSession({
      id: '01ARZ3NDEKTSV4RRFFQ69G5FAX',
      date: '2026-12-01',
      title: 'Synthetic long run',
    });
    const { services } = createHarness({ plans: [makePlan([runToday(), lateSession])] });
    const { container } = renderReviewsPage(services, '/reviews');

    await waitFor(() => {
      const text = visibleText(container);
      if (!text.includes('Synthetic easy run') || !text.includes('Synthetic long run')) {
        throw new Error(`the pending list never rendered; text: ${JSON.stringify(text)}`);
      }
    });

    const hrefs = linksIn(container);
    expect(hrefs).toContain(`/reviews?review=${RUN_TODAY_ID}`);
    expect(hrefs).toContain(`/reviews?review=${lateSession.id}`);

    const text = visibleText(container);
    expect(text, 'the session date is shown').toMatch(/2026-12-01|Dec[a-z]*\s*1\b/i);
    expect(text, 'the late session carries a word, not a colour').toMatch(/\blate\b/i);

    // The list itself is not the form: opening a review is a link, not an inline form.
    expectNoForm(container);
  });
});

describe('AC-F02-12 — an unknown or hidden id renders an honest error and no form', () => {
  it('refuses a foreign id without inventing a review', async () => {
    const { services } = createHarness({ plans: [makePlan([runToday()])] });
    const { container } = renderReviewsPage(services, `/reviews?review=${FOREIGN_ID}`);

    await waitFor(() => {
      expectHonestError(container);
    });

    expectNoForm(container);
  });

  it('refuses a session whose review window is over (8 days old)', async () => {
    const stale = makeSession({
      id: '01ARZ3NDEKTSV4RRFFQ69G5FAY',
      date: '2026-11-30',
      title: 'Synthetic recovery run',
    });
    const { services } = createHarness({ plans: [makePlan([stale])] });
    const { container } = renderReviewsPage(services, `/reviews?review=${stale.id}`);

    await waitFor(() => {
      expectHonestError(container);
    });

    expectNoForm(container);
  });
});
