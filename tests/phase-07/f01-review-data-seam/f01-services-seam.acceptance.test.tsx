/**
 * F01 — the `ReviewServices` seam (AC-F01-1; REQ-F01-1; DR-86).
 *
 * Contract under test:
 * - components never build a store, a clock or a zone: they read them from the
 *   provider (`ReviewServicesProvider` / `useReviewServices`), and the card also
 *   accepts an explicit `services` prop (card §Interface Contract
 *   `<HomeReviewCards services?: ReviewServices>`);
 * - a **missing provider throws** — no silent fallback that would construct a real
 *   adapter inside a component (DR-86);
 * - the pending decision uses the injected `now`/`timeZone`, never the wall clock,
 *   so rendering the same store under a different injected clock changes what is
 *   pending;
 * - a rejecting store does not take the screen down and logs nothing.
 *
 * The browser wiring (`createBrowserReviewServices` / `getBrowserReviewServices`)
 * is lazy by construction; the static pin for that lives in
 * `f01-source-pins.test.mjs`, because "no adapter was built" is only observable in
 * the source (DR-86).
 */
/** @vitest-environment jsdom */
import { describe, expect, it } from 'vitest';
import type { ReactElement } from 'react';
import { render, waitFor } from '@testing-library/react';

import { createHarness, makePlan, makeSession } from './f01-fixtures';
import {
  appConsoleCalls,
  installTripwires,
  linkHrefs,
  renderCards,
  renderCardsWithProp,
  useReviewServices,
  visibleText,
} from './f01-dom';

/** A minimal consumer of the seam, used to prove the provider is required. */
function Probe(): ReactElement {
  const services = useReviewServices();

  return <span>{services.timeZone}</span>;
}

describe('AC-F01-1 — the seam is injected, never built by a component', () => {
  it('drives the card from an explicitly passed `services` prop', async () => {
    const { services, store } = createHarness({
      plans: [makePlan([makeSession({ id: '01ARZ3NDEKTSV4RRFFQ69G5FE0', date: '2026-12-07' })])],
    });
    const { container } = renderCardsWithProp(services);

    await waitFor(() => {
      expect(linkHrefs(container)).toEqual(['/reviews?review=01ARZ3NDEKTSV4RRFFQ69G5FE0']);
    });
    expect(store.calls).toContain('listPlans');
  });

  it('throws when a component reads the seam without a provider', () => {
    // `render` rethrows a render-time error, so a silent fallback would show here as
    // "no throw" instead of the wiring error the card requires.
    expect(() => render(<Probe />)).toThrow(/provider/i);
  });

  it('decides what is pending from the injected clock and zone, not the wall clock', async () => {
    const session = makeSession({
      id: '01ARZ3NDEKTSV4RRFFQ69G5FE1',
      date: '2019-12-31',
      title: 'Synthetic backfilled run',
    });

    const early = createHarness({ plans: [makePlan([session])] });
    const earlyTree = renderCards({
      store: early.store,
      // 2020-01-01 07:00 in Jakarta: 1 h past the session's noon anchor.
      now: (): string => '2020-01-01T00:00:00.000Z',
      timeZone: 'Asia/Jakarta',
    });
    await waitFor(() => {
      expect(linkHrefs(earlyTree.container)).toEqual([
        '/reviews?review=01ARZ3NDEKTSV4RRFFQ69G5FE1',
      ]);
    });

    const late = createHarness({ plans: [makePlan([session])] });
    const lateTree = renderCards({
      store: late.store,
      now: (): string => '2030-01-01T00:00:00.000Z',
      timeZone: 'Asia/Jakarta',
    });
    await waitFor(() => {
      expect(visibleText(lateTree.container)).toMatch(/no reviews pending/i);
    });
    expect(linkHrefs(lateTree.container)).toEqual([]);
  });

  it('survives a rejecting store and logs nothing', async () => {
    const tripwires = installTripwires();
    const { services, store } = createHarness({
      plans: [
        makePlan([
          makeSession({
            id: '01ARZ3NDEKTSV4RRFFQ69G5FE2',
            date: '2026-12-07',
          }),
        ]),
      ],
    });
    store.failNext('listPlans', new Error('adapter refused the list'));

    const { container } = renderCards(services);

    // The card may show any honest state; what it may not do is take the screen
    // down or reject into the void.
    await waitFor(() => {
      expect(visibleText(container).length).toBeGreaterThan(0);
    });
    expect(container.isConnected).toBe(true);

    tripwires.restore();
    expect(tripwires.networkCalls).toEqual([]);
    expect(appConsoleCalls(tripwires.consoleCalls)).toEqual([]);
  });
});
