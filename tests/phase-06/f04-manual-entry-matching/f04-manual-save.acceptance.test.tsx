/**
 * @vitest-environment jsdom
 *
 * F04 — the manual save path through the `/plan` import section (REQ-F04-2, REQ-F04-4;
 * AC-F04-2, AC-F04-4).
 *
 * The manual draft is not saved by the form itself: REQ-F04-2 says a manual save goes through
 * the *same* `buildActivityRecord` + duplicate check + `store.saveActivity` path as a file
 * import, and the card's Allowed Files grant `ImportPanel.tsx` exactly "the shared save call +
 * `resolvePlannedSessionId` wiring". So the save is driven here through the import section the
 * `/plan` page mounts, with the injected `ActivityStore` double (DR-74 §C: no Dexie, no
 * IndexedDB, no Worker in jsdom).
 *
 * What is pinned:
 * - one manual record with `source 'manual'`, `fileSha256 null`, `laps []`, the injected zone's
 *   `localDate`, and the `plannedSessionId` REQ-F04-4 resolves (or `null` when the plan is
 *   absent / covers no session that day);
 * - the record is a valid Phase 2 `Activity` (nothing was invented for Phase 6);
 * - a duplicate (start time within ± 300 s and distance within 5 %) is refused with the pinned
 *   `Already imported for ` message and nothing is written;
 * - an adapter rejection (quota) is reported in a bounded message and leaves the form usable.
 */
import { activitySchema } from '@coach/shared';
import type { Activity, Plan } from '@coach/shared';
import { waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ImportPanel } from '../../../apps/web/src/import/ImportPanel';

import {
  alertText,
  clickSave,
  fieldByLabel,
  fillStart,
  openManualEntry,
  renderWithServices,
  saveButton,
  setValue,
} from './f04-dom';
import { createFakeActivityStore, type FakeActivityStore } from './f04-fakes';
import {
  FIELD_LABELS,
  FIXED_NOW,
  FIXED_TIME_ZONE,
  PAST_DATE,
  makeActivityOn,
  makePlanFromSessions,
  sessionId,
  ulid,
} from './f04-fixtures';

/* -------------------------------------------------------------------------- */
/* Harness                                                                    */
/* -------------------------------------------------------------------------- */

interface PanelHarness {
  readonly store: FakeActivityStore;
  readonly container: HTMLElement;
}

async function renderPanel(
  options: {
    plans?: readonly Plan[];
    activities?: readonly Activity[];
  } = {},
): Promise<PanelHarness> {
  const store = createFakeActivityStore({
    plans: options.plans ?? [],
    activities: options.activities ?? [],
  });

  const view = renderWithServices(
    {
      store,
      // No file is chosen: a parse call in this suite would be a defect.
      parseFile: () => Promise.reject(new Error('the manual path must not parse a file')),
      now: () => FIXED_NOW,
      timeZone: FIXED_TIME_ZONE,
    },
    <ImportPanel />,
  );

  await openManualEntry(view.container);

  return { store, container: view.container };
}

/** Type a run into the manual form (values in the UI's units: km, `mm:ss`). */
function enterRun(
  container: HTMLElement,
  run: { start: string; distanceKm: string; duration: string },
): void {
  fillStart(container, run.start);
  setValue(fieldByLabel(container, FIELD_LABELS.distance), run.distanceKm);
  setValue(fieldByLabel(container, FIELD_LABELS.duration), run.duration);
}

/** Wait until the store holds `count` records, then return the last one. */
async function waitForRecordCount(store: FakeActivityStore, count: number): Promise<void> {
  await waitFor(() => {
    if (store.records.length !== count) {
      throw new Error(
        `expected ${String(count)} stored activit${count === 1 ? 'y' : 'ies'}, found ${String(
          store.records.length,
        )}: ${JSON.stringify(store.records.map((record) => record.distanceM))}`,
      );
    }
  });
}

/* -------------------------------------------------------------------------- */
/* AC-F04-2 — one manual record, resolved to the same-date session            */
/* -------------------------------------------------------------------------- */

describe('AC-F04-2 — a manual save writes exactly one linked activity', () => {
  it('stores one manual record with the injected local date and the resolved session id', async () => {
    const plan = makePlanFromSessions([{ id: 'A1', date: PAST_DATE, plannedDistanceM: 10_000 }]);
    const harness = await renderPanel({ plans: [plan] });

    enterRun(harness.container, {
      start: `${PAST_DATE}T14:05`,
      distanceKm: '7',
      duration: '45:00',
    });
    clickSave(harness.container);

    await waitForRecordCount(harness.store, 1);
    const record = harness.store.records[0] as Activity;

    expect(record.source).toBe('manual');
    expect(record.fileSha256).toBeNull();
    expect(record.laps).toEqual([]);
    expect(record.distanceM).toBe(7_000);
    expect(record.movingTimeS).toBe(2_700);
    // DR-75 item 6: the local date comes from the injected zone, not from the runtime zone.
    expect(record.localDate).toBe(PAST_DATE);
    // REQ-F04-4: the run session on that local date.
    expect(record.plannedSessionId).toBe(sessionId('A1'));

    // Nothing was invented for Phase 6: the stored document is a valid Phase 2 Activity.
    const parsed = activitySchema.safeParse(record);
    expect(
      parsed.success,
      `record rejected by activitySchema: ${parsed.error?.message ?? ''}`,
    ).toBe(true);

    // The duplicate rule is re-checked against the stored list on every save (REQ-F04-2).
    expect(harness.store.calls).toContain('listActivities');
  });

  it('stores the record with a null link when no plan covers the run', async () => {
    const harness = await renderPanel();

    enterRun(harness.container, {
      start: `${PAST_DATE}T14:05`,
      distanceKm: '7',
      duration: '45:00',
    });
    clickSave(harness.container);

    await waitForRecordCount(harness.store, 1);
    expect((harness.store.records[0] as Activity).plannedSessionId).toBeNull();
  });

  it('resolves to the closest planned distance when two run sessions share the local date', async () => {
    const plan = makePlanFromSessions([
      { id: 'A1', date: PAST_DATE, plannedDistanceM: 8_000 },
      { id: 'A2', date: PAST_DATE, plannedDistanceM: 12_000 },
    ]);
    const harness = await renderPanel({ plans: [plan] });

    enterRun(harness.container, {
      start: `${PAST_DATE}T14:05`,
      distanceKm: '11.5',
      duration: '60:00',
    });
    clickSave(harness.container);

    await waitForRecordCount(harness.store, 1);
    expect((harness.store.records[0] as Activity).plannedSessionId).toBe(sessionId('A2'));
  });
});

/* -------------------------------------------------------------------------- */
/* AC-F04-4 — the duplicate rule applies to manual entry too                  */
/* -------------------------------------------------------------------------- */

describe('AC-F04-4 — a duplicate manual entry is refused', () => {
  it('refuses a run within ±5 % distance and ±5 minutes of a stored one, writing nothing', async () => {
    // The stored record: same local date, 10 000 m, start 07:05Z ± 1 min.
    const existing = makeActivityOn(PAST_DATE, 10_000, {
      id: ulid('B1'),
      startTime: `${PAST_DATE}T07:06:00.000Z`,
      source: 'gpx',
      fileSha256: 'ab'.repeat(32),
    });
    const harness = await renderPanel({ activities: [existing] });

    // 10.2 km is inside 5 % of 10 km; 14:05 in Asia/Jakarta is 07:05Z.
    enterRun(harness.container, {
      start: `${PAST_DATE}T14:05`,
      distanceKm: '10.2',
      duration: '50:00',
    });
    clickSave(harness.container);

    // Give the async save path a chance to write before asserting that it did not.
    await waitFor(() => {
      const message = alertText(harness.container);

      if (message === null) {
        throw new Error(
          `no duplicate message was reported (records: ${String(harness.store.records.length)})`,
        );
      }
    });

    expect(harness.store.records, 'a detected duplicate must write nothing').toHaveLength(1);
    expect(harness.store.records[0]?.id).toBe(existing.id);

    const message = alertText(harness.container) ?? '';
    // The card pins the duplicate message prefix.
    expect(message).toMatch(/already imported for/i);
    expect(message.length, 'a duplicate message is bounded (DR-75 item 11)').toBeLessThanOrEqual(
      200,
    );
  });
});

/* -------------------------------------------------------------------------- */
/* Failure modes — adapter rejection                                          */
/* -------------------------------------------------------------------------- */

describe('AC-F04-2 / failure mode — an adapter rejection is reported, not thrown', () => {
  it('shows a bounded save error, leaks no adapter text and leaves the form usable', async () => {
    const harness = await renderPanel();
    harness.store.failNextSave(new Error('quota exceeded: activities'));

    enterRun(harness.container, {
      start: `${PAST_DATE}T14:05`,
      distanceKm: '7',
      duration: '45:00',
    });
    clickSave(harness.container);

    await waitFor(() => {
      if (alertText(harness.container) === null) {
        throw new Error('a failed save must be reported to the user');
      }
    });

    const message = alertText(harness.container) ?? '';
    expect(message).toMatch(/could not be saved|try again|not saved/i);
    expect(message, 'the adapter message must not be echoed').not.toContain('quota exceeded');
    expect(message.length).toBeLessThanOrEqual(200);
    expect(harness.store.records, 'a failed write stores nothing').toHaveLength(0);
    // Not stuck: the save control is still there for another attempt.
    expect(saveButton(harness.container)).toBeDefined();
  });
});
