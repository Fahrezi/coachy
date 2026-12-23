/**
 * F03 — the strength session's entry point on `/reviews` (AC-F03-11; REQ-F03-10,
 * DR-84).
 *
 * Contract under test:
 * - `/reviews?strength=<plannedSessionId>` opens **this** session's strength screen;
 * - the `/reviews` pending list links a pending strength session to
 *   `/reviews?strength=<id>` (the F02 list linked run sessions to `?review=`);
 * - an id that belongs to no session renders no strength form — no session is
 *   invented;
 * - nothing here adds a route or a nav entry: the source pins in
 *   `f03-source-pins.test.mjs` hold the byte-identical route table and nav array.
 *
 * Everything is injected (DR-86): the store, the clock at `FIXED_NOW` (1 h past the
 * noon anchor of the 2026-12-07 session) and the `Asia/Jakarta` zone.
 */
/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest';
import { waitFor } from '@testing-library/react';

import { createF03Harness, makePlan, strengthTemplates, strengthToday } from './f03-fixtures';
import {
  escapeRegExp,
  exerciseCard,
  interactiveElements,
  linksIn,
  liveMessages,
  renderReviewsPage,
  visibleText,
  waitForStrengthScreen,
  waitForText,
  weightInputs,
} from './f03-dom';

/** A valid ULID that belongs to no planned session (a foreign id). */
const FOREIGN_ID = '01ARZ3NDEKTSV4RRFFQ69G5FZZ';

describe('REQ-F03-10 — /reviews?strength=<id> opens the strength session', () => {
  it('renders the strength session named in the query string, with its template exercises', async () => {
    const session = strengthToday('A');
    const harness = createF03Harness({ plans: [makePlan([session])] });
    const { container } = renderReviewsPage(harness.services, `/reviews?strength=${session.id}`);

    await waitForStrengthScreen(container);
    await waitForText(
      container,
      new RegExp(escapeRegExp(strengthTemplates().A.exercises[0]?.name ?? ''), 'i'),
    );

    for (const exercise of strengthTemplates().A.exercises) {
      expect(
        weightInputs(exerciseCard(container, exercise.name)).length,
        `${exercise.exerciseId} renders its set rows`,
      ).toBe(exercise.plannedSets);
    }

    expect(
      visibleText(container),
      'the screen names the session it is logging (title or date)',
    ).toMatch(new RegExp(`${escapeRegExp(session.title)}|${session.date}`));
  });
});

describe('REQ-F03-10 — the pending list links a strength session here', () => {
  it('links a pending strength session to /reviews?strength=<plannedSessionId>', async () => {
    const session = strengthToday('A');
    const harness = createF03Harness({ plans: [makePlan([session])] });
    const { container } = renderReviewsPage(harness.services, '/reviews');

    await waitForText(container, new RegExp(escapeRegExp(session.title), 'i'));

    expect(
      linksIn(container),
      'the pending list links the strength session to ?strength= (REQ-F03-10)',
    ).toContain(`/reviews?strength=${session.id}`);
  });
});

describe('AC-F03-11 — an unknown strength id renders no form', () => {
  it('refuses a foreign id without inventing a session', async () => {
    const session = strengthToday('A');
    const harness = createF03Harness({ plans: [makePlan([session])] });
    const { container } = renderReviewsPage(harness.services, `/reviews?strength=${FOREIGN_ID}`);

    await waitFor(() => {
      const messages = liveMessages(container).join(' ');
      const text = visibleText(container);

      if (!(
        messages !== '' || /not available|unavailable|not found|unknown|no longer/i.test(text)
      )) {
        throw new Error(`expected an honest line for an unknown id, got ${JSON.stringify(text)}`);
      }
    });

    expect(weightInputs(container), 'no strength form is invented for a foreign id').toHaveLength(
      0,
    );
    expect(container.querySelectorAll('form'), 'no form element renders').toHaveLength(0);
    expect(
      interactiveElements(container).filter((element) =>
        /\bsets?\b|confirm/i.test(element.textContent ?? ''),
      ),
      'no set control renders',
    ).toHaveLength(0);
  });
});
