/**
 * @vitest-environment jsdom
 *
 * F04 — the match summary (REQ-F04-7, REQ-F04-10; AC-F04-11, AC-F04-12).
 *
 * Written from the card before the implementation exists. The matches are produced by the real
 * `matchActivities` from a plan and activities, so the rendered words are the *derived* statuses
 * and not a prop a test could fabricate.
 *
 * What is pinned: every planned session appears with its status word (`Done`, `Partial`,
 * `Missed`, and `Planned` for `pending` — the card's UI label), its local date and its planned
 * distance in km; the summary renders no `<a>`, no `<table>` and no fixed pixel width; and a
 * script payload in a session title stays text (AGENTS: free text is untrusted).
 */
import { describe, expect, it } from 'vitest';

import { MatchSummary } from '../../../apps/web/src/import/MatchSummary';
import { matchActivities } from '../../../apps/web/src/import/match';

import { fixedWidthViolations, renderWithServices } from './f04-dom';
import { createFakeActivityStore } from './f04-fakes';
import {
  FIXED_NOW,
  FIXED_TIME_ZONE,
  FUTURE_DATE,
  PAST_DATE,
  TODAY,
  XSS_PAYLOADS,
  makeActivityOn,
  makePlanFromSessions,
  ulid,
} from './f04-fixtures';

/** A four-session plan covering done, partial, missed and pending in one render. */
function fourStatusPlan(): ReturnType<typeof makePlanFromSessions> {
  return makePlanFromSessions([
    { id: 'A1', date: '2026-11-10', plannedDistanceM: 10_000, title: 'Synthetic done run' },
    { id: 'A2', date: '2026-11-17', plannedDistanceM: 10_000, title: 'Synthetic partial run' },
    { id: 'A3', date: '2026-11-24', plannedDistanceM: 10_000, title: 'Synthetic missed run' },
    { id: 'A4', date: FUTURE_DATE, plannedDistanceM: 10_000, title: 'Synthetic planned run' },
  ]);
}

function renderSummary(matches: ReturnType<typeof matchActivities>): HTMLElement {
  const view = renderWithServices(
    {
      store: createFakeActivityStore(),
      parseFile: () => Promise.reject(new Error('the summary parses nothing')),
      now: () => FIXED_NOW,
      timeZone: FIXED_TIME_ZONE,
    },
    <MatchSummary matches={matches} />,
  );

  return view.container;
}

describe('AC-F04-11 — every session is rendered with its derived status', () => {
  it('shows Done, Partial, Missed and Planned with the date and the planned distance', () => {
    const plan = fourStatusPlan();
    const activities = [
      // 100 % of the plan on the first date -> done.
      makeActivityOn('2026-11-10', 10_000, { id: ulid('B1'), plannedSessionId: null }),
      // 50 % on the second date -> partial.
      makeActivityOn('2026-11-17', 5_000, { id: ulid('B2'), plannedSessionId: null }),
      // Nothing on 2026-11-24 -> missed; nothing on the future date -> pending.
    ];

    const matches = matchActivities({ plan, activities, today: TODAY });
    const container = renderSummary(matches);
    const text = container.textContent ?? '';

    expect(text).toMatch(/Done/);
    expect(text).toMatch(/Partial/);
    expect(text).toMatch(/Missed/);
    // REQ-F04-7: the UI label for `pending` is exactly `Planned`.
    expect(text).toMatch(/Planned/);
    expect(text).not.toMatch(/Pending/i);

    for (const date of ['2026-11-10', '2026-11-17', '2026-11-24', FUTURE_DATE]) {
      expect(text, `the summary must show the local date ${date}`).toContain(date);
    }

    // Units are formatted in the UI only: meters become km (card §Interface Contract).
    expect(text).toMatch(/10(?:\.0+)?\s*km/);
    // Where present, the matched distance is shown too (5 km of a 10 km plan on the second date).
    expect(text).toMatch(/5(?:\.0+)?\s*km/);
  });
});

describe('AC-F04-11 — the summary is fluid and link-free', () => {
  it('renders no link, no table and no fixed pixel width above 320 px', () => {
    const plan = fourStatusPlan();
    const container = renderSummary(
      matchActivities({
        plan,
        activities: [makeActivityOn(PAST_DATE, 10_000, { id: ulid('B1') })],
        today: TODAY,
      }),
    );

    expect(container.querySelectorAll('a')).toHaveLength(0);
    expect(container.querySelectorAll('table')).toHaveLength(0);
    expect(
      fixedWidthViolations(container.outerHTML),
      'the summary must stay fluid at 375 px',
    ).toEqual([]);
  });
});

describe('AC-F04-12 — untrusted session text stays text', () => {
  it('renders a script payload in a session title verbatim, as text, with no injected element', () => {
    const payload = XSS_PAYLOADS[1];
    const plan = makePlanFromSessions([
      { id: 'A1', date: PAST_DATE, plannedDistanceM: 10_000, title: payload },
    ]);

    const container = renderSummary(matchActivities({ plan, activities: [], today: TODAY }));

    expect(container.textContent ?? '').toContain(payload);
    expect(container.querySelectorAll('script')).toHaveLength(0);
    expect(container.querySelectorAll('img, svg')).toHaveLength(0);
    // The payload is text, not an attribute the browser would act on. Asserted on the *attributes*
    // of the rendered element tree: HTML serialization escapes only `<`, `>`, `&` and `"`, so a
    // text node legitimately keeps `onerror=alert(1)` contiguous in `outerHTML` while remaining
    // inert. No element may carry an event-handler attribute, and the payload may not have become
    // an element at all.
    const handlerAttributes = [...container.querySelectorAll('*')].flatMap((element) =>
      [...element.attributes]
        .filter((attribute) => /^on/i.test(attribute.name))
        .map((attribute) => `${element.tagName.toLowerCase()}[${attribute.name}]`),
    );
    expect(handlerAttributes, 'the payload must not become an event-handler attribute').toEqual([]);
    expect(container.querySelectorAll('[onerror], [onload], [onclick]')).toHaveLength(0);
    // The markup the payload names stays inert text inside the one title element.
    expect(container.querySelectorAll('ul > li')).toHaveLength(1);
    expect(container.querySelector('ul > li > span')?.textContent).toContain(payload);
  });
});
